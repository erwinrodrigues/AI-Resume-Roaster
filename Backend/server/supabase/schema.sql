create table if not exists public.roasts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  user_email text,
  filename text,
  roast text not null,
  suggestions jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists roasts_user_id_created_at_idx
  on public.roasts (user_id, created_at desc);

alter table public.roasts enable row level security;
