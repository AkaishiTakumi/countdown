import type {
  Countdown,
  CountdownVisibility,
  CreateCountdownRequest,
} from '../shared/types.ts';
import { getCurrentUser } from './auth.ts';
import { sql } from './db.ts';

interface CountdownRow {
  id: string;
  owner_id: string;
  owner_name: string;
  visibility: CountdownVisibility;
  title: string;
  starts_at: Date | string;
  target_at: Date | string;
  created_at: Date | string;
  updated_at: Date | string;
}

function toCountdown(row: CountdownRow): Countdown {
  return {
    id: row.id,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    visibility: row.visibility,
    title: row.title,
    startsAt: new Date(row.starts_at).toISOString(),
    targetAt: new Date(row.target_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function error(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listCountdowns(request: Request): Promise<Response> {
  const visibility = new URL(request.url).searchParams.get('visibility');
  if (visibility !== 'personal' && visibility !== 'shared') {
    return error('visibility must be personal or shared', 400);
  }

  if (visibility === 'personal') {
    const user = await getCurrentUser(request);
    if (!user) return error('Not logged in', 401);

    const rows = await sql<CountdownRow[]>`
      SELECT countdowns.*, users.display_name AS owner_name
      FROM countdowns
      JOIN users ON users.id = countdowns.owner_id
      WHERE countdowns.visibility = 'personal'
        AND countdowns.owner_id = ${user.id}
      ORDER BY countdowns.target_at ASC
    `;
    return Response.json(rows.map(toCountdown));
  }

  const rows = await sql<CountdownRow[]>`
    SELECT countdowns.*, users.display_name AS owner_name
    FROM countdowns
    JOIN users ON users.id = countdowns.owner_id
    WHERE countdowns.visibility = 'shared'
    ORDER BY countdowns.target_at ASC
  `;
  return Response.json(rows.map(toCountdown));
}

export async function createCountdown(request: Request): Promise<Response> {
  const user = await getCurrentUser(request);
  if (!user) return error('Not logged in', 401);

  let body: Partial<CreateCountdownRequest>;
  try {
    body = (await request.json()) as Partial<CreateCountdownRequest>;
  } catch {
    return error('Invalid JSON', 400);
  }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const startsAt = new Date(body.startsAt ?? '');
  const targetAt = new Date(body.targetAt ?? '');

  if (body.visibility !== 'personal' && body.visibility !== 'shared') {
    return error('visibility must be personal or shared', 400);
  }
  if (title.length === 0 || title.length > 100) {
    return error('title must be 1 to 100 characters', 400);
  }
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(targetAt.getTime())) {
    return error('startsAt and targetAt must be valid dates', 400);
  }
  if (targetAt <= startsAt) {
    return error('targetAt must be after startsAt', 400);
  }

  const rows = await sql<CountdownRow[]>`
    INSERT INTO countdowns (owner_id, visibility, title, starts_at, target_at)
    VALUES (
      ${user.id},
      ${body.visibility},
      ${title},
      ${startsAt.toISOString()},
      ${targetAt.toISOString()}
    )
    RETURNING *, ${user.displayName} AS owner_name
  `;

  const created = rows[0];
  if (!created) return error('Failed to create countdown', 500);
  return Response.json(toCountdown(created), { status: 201 });
}

export async function getCountdown(request: Request, id: string): Promise<Response> {
  if (!UUID_PATTERN.test(id)) return error('Not Found', 404);

  const rows = await sql<CountdownRow[]>`
    SELECT countdowns.*, users.display_name AS owner_name
    FROM countdowns
    JOIN users ON users.id = countdowns.owner_id
    WHERE countdowns.id = ${id}
  `;

  const row = rows[0];
  if (!row) return error('Not Found', 404);

  if (row.visibility === 'personal') {
    const user = await getCurrentUser(request);
    if (!user || user.id !== row.owner_id) return error('Not Found', 404);
  }

  return Response.json(toCountdown(row));
}

export async function deleteCountdown(request: Request, id: string): Promise<Response> {
  const user = await getCurrentUser(request);
  if (!user) return error('Not logged in', 401);
  if (!UUID_PATTERN.test(id)) return error('Not Found', 404);

  const rows = await sql<{ id: string }[]>`
    DELETE FROM countdowns
    WHERE id = ${id} AND owner_id = ${user.id}
    RETURNING id
  `;

  if (!rows[0]) return error('Not Found', 404);
  return new Response(null, { status: 204 });
}
