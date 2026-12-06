import pg from "pg";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL?.trim();

export const pool = connectionString
  ? new Pool({ connectionString, ssl: false })
  : null;

export async function ensureRoastsTable() {
  if (!pool) return;

  try {
    await pool.query(`
      create table if not exists public.roasts (
        id uuid primary key default gen_random_uuid(),
        user_id text not null,
        user_email text,
        filename text,
        roast text not null,
        suggestions jsonb not null,
        created_at timestamptz not null default now()
      )
    `);
    await pool.query(`
      create index if not exists roasts_user_id_created_at_idx
        on public.roasts (user_id, created_at desc)
    `);
  } catch (error) {
    console.error(error);
  }
}

export async function insertRoast({ userId, userEmail, filename, roast, suggestions }) {
  if (!pool) {
    throw new Error("DATABASE_URL is not set.");
  }

  const result = await pool.query(
    `INSERT INTO public.roasts (user_id, user_email, filename, roast, suggestions)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     RETURNING id, filename, roast, suggestions, created_at`,
    [userId, userEmail, filename, roast, JSON.stringify(suggestions)],
  );

  return result.rows[0];
}

export async function listRoastsForUser(userId) {
  if (!pool) return [];

  const result = await pool.query(
    `SELECT id, filename, roast, suggestions, created_at
     FROM public.roasts
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 20`,
    [userId],
  );

  return result.rows;
}
