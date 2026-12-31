import type { User } from '../shared/types.ts';
import { sql } from './db.ts';

const SESSION_COOKIE = 'session';
const STATE_COOKIE = 'oauth_state';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

interface UserRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

interface GitHubUser {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
  };
}

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString('base64url');
}

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Buffer.from(digest).toString('hex');
}

function parseCookies(request: Request): Map<string, string> {
  const cookies = new Map<string, string>();
  const header = request.headers.get('cookie');
  if (!header) return cookies;

  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    cookies.set(part.slice(0, index).trim(), part.slice(index + 1).trim());
  }
  return cookies;
}

function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  const protocol = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '');
  const host = request.headers.get('x-forwarded-host') ?? url.host;
  return `${protocol}://${host}`;
}

function callbackUrl(request: Request): string {
  return new URL('/auth/github/callback', requestOrigin(request)).toString();
}

function cookie(
  request: Request,
  name: string,
  value: string,
  maxAgeSeconds: number,
): string {
  const secure = requestOrigin(request).startsWith('https://') ? '; Secure' : '';
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

function githubConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env['GITHUB_CLIENT_ID'];
  const clientSecret = process.env['GITHUB_CLIENT_SECRET'];
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function startGitHubLogin(request: Request): Response {
  const config = githubConfig();
  if (!config) {
    return Response.json({ error: 'GitHub login is not configured' }, { status: 503 });
  }

  const state = randomToken();
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('redirect_uri', callbackUrl(request));
  url.searchParams.set('scope', 'read:user');
  url.searchParams.set('state', state);

  return new Response(null, {
    status: 302,
    headers: {
      'Location': url.toString(),
      'Set-Cookie': cookie(request, STATE_COOKIE, state, 600),
    },
  });
}

async function findOrCreateUser(githubUser: GitHubUser): Promise<User> {
  const displayName = githubUser.name ?? githubUser.login;
  const providerUserId = String(githubUser.id);

  const existing = await sql<UserRow[]>`
    SELECT users.id, users.display_name, users.avatar_url
    FROM auth_accounts
    JOIN users ON users.id = auth_accounts.user_id
    WHERE auth_accounts.provider = 'github'
      AND auth_accounts.provider_user_id = ${providerUserId}
  `;

  const existingUser = existing[0];
  if (existingUser) {
    const updated = await sql<UserRow[]>`
      UPDATE users
      SET display_name = ${displayName},
          avatar_url = ${githubUser.avatar_url},
          updated_at = now()
      WHERE id = ${existingUser.id}
      RETURNING id, display_name, avatar_url
    `;
    const updatedUser = updated[0];
    if (!updatedUser) throw new Error('Failed to update user');
    return toUser(updatedUser);
  }

  const created = await sql<UserRow[]>`
    INSERT INTO users (display_name, avatar_url)
    VALUES (${displayName}, ${githubUser.avatar_url})
    RETURNING id, display_name, avatar_url
  `;

  const createdUser = created[0];
  if (!createdUser) throw new Error('Failed to create user');

  await sql`
    INSERT INTO auth_accounts (provider, provider_user_id, user_id)
    VALUES ('github', ${providerUserId}, ${createdUser.id})
  `;

  return toUser(createdUser);
}

export async function handleGitHubCallback(request: Request): Promise<Response> {
  const config = githubConfig();
  if (!config) {
    return Response.json({ error: 'GitHub login is not configured' }, { status: 503 });
  }

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = parseCookies(request).get(STATE_COOKIE);

  if (!code || !state || !expectedState || state !== expectedState) {
    return Response.json({ error: 'Invalid OAuth state' }, { status: 400 });
  }

  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: callbackUrl(request),
    }),
  });

  if (!tokenResponse.ok) {
    return Response.json({ error: 'Failed to exchange GitHub code' }, { status: 502 });
  }

  const token = (await tokenResponse.json()) as {
    access_token?: string;
  };
  if (!token.access_token) {
    return Response.json({ error: 'Failed to exchange GitHub code' }, { status: 502 });
  }

  const userResponse = await fetch('https://api.github.com/user', {
    headers: {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${token.access_token}`,
      'User-Agent': 'countdown-app',
    },
  });

  if (!userResponse.ok) {
    return Response.json({ error: 'Failed to fetch GitHub user' }, { status: 502 });
  }

  const githubUser = (await userResponse.json()) as GitHubUser;
  const user = await findOrCreateUser(githubUser);

  const sessionToken = randomToken();
  await sql`
    INSERT INTO sessions (id, user_id, expires_at)
    VALUES (
      ${await hashToken(sessionToken)},
      ${user.id},
      now() + interval '30 days'
    )
  `;

  const headers = new Headers({ Location: '/' });
  headers.append(
    'Set-Cookie',
    cookie(request, SESSION_COOKIE, sessionToken, SESSION_MAX_AGE_SECONDS),
  );
  headers.append('Set-Cookie', cookie(request, STATE_COOKIE, '', 0));

  return new Response(null, { status: 302, headers });
}

export async function getCurrentUser(request: Request): Promise<User | null> {
  const sessionToken = parseCookies(request).get(SESSION_COOKIE);
  if (!sessionToken) return null;

  const rows = await sql<UserRow[]>`
    SELECT users.id, users.display_name, users.avatar_url
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.id = ${await hashToken(sessionToken)}
      AND sessions.expires_at > now()
  `;

  return rows[0] ? toUser(rows[0]) : null;
}

export async function handleMe(request: Request): Promise<Response> {
  const user = await getCurrentUser(request);
  if (!user) {
    return Response.json({ error: 'Not logged in' }, { status: 401 });
  }
  return Response.json(user);
}

export async function handleLogout(request: Request): Promise<Response> {
  const sessionToken = parseCookies(request).get(SESSION_COOKIE);
  if (sessionToken) {
    await sql`
      DELETE FROM sessions
      WHERE id = ${await hashToken(sessionToken)}
    `;
  }

  return new Response(null, {
    status: 204,
    headers: {
      'Set-Cookie': cookie(request, SESSION_COOKIE, '', 0),
    },
  });
}
