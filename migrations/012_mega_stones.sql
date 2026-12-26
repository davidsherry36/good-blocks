create table if not exists mega_stones (
  id text primary key,
  owner text not null,
  user_id text,
  title text not null,
  kind text not null,
  status text not null,
  horizon text not null default '',
  target_date date,
  aim text not null default '',
  stone_id text not null default 'make',
  seed_key text,
  created_at timestamptz not null default now(),
  sealed_at timestamptz
);

create unique index if not exists mega_stones_owner_seed_idx
  on mega_stones (owner, seed_key)
  where seed_key is not null;

create index if not exists mega_stones_owner_idx on mega_stones (owner, status, created_at);

create table if not exists mega_milestones (
  id text primary key,
  owner text not null,
  mega_id text not null references mega_stones (id) on delete cascade,
  title text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists mega_milestones_mega_idx on mega_milestones (owner, mega_id, created_at);

create table if not exists mega_sessions (
  id text primary key,
  owner text not null,
  mega_id text not null references mega_stones (id) on delete cascade,
  block_id text,
  minutes integer not null,
  note text not null default '',
  started_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists mega_sessions_mega_idx on mega_sessions (owner, mega_id, started_at);

create table if not exists mega_seeds (
  owner text primary key,
  seeded_at timestamptz not null default now()
);

alter table active_timers add column if not exists mega_stone_id text;
alter table blocks add column if not exists mega_stone_id text;
