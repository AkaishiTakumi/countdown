import { sql } from 'bun';

export { sql };

export async function initializeDatabase(): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      display_name text NOT NULL,
      avatar_url text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS auth_accounts (
      provider text NOT NULL,
      provider_user_id text NOT NULL,
      user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (provider, provider_user_id)
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id text PRIMARY KEY,
      user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS countdowns (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      visibility text NOT NULL CHECK (visibility IN ('personal', 'shared')),
      title varchar(100) NOT NULL,
      starts_at timestamptz NOT NULL,
      target_at timestamptz NOT NULL CHECK (target_at > starts_at),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS countdowns_visibility_target_at_idx
      ON countdowns (visibility, target_at)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS countdowns_owner_id_idx
      ON countdowns (owner_id)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS sessions_user_id_idx
      ON sessions (user_id)
  `;
}
