create table if not exists profiles (
  owner text primary key,
  seeded_at timestamptz not null default now()
);

create table if not exists activities (
  id text primary key,
  owner text not null,
  slug text,
  name text not null,
  short_name text not null,
  category text not null,
  icon text not null,
  custom boolean not null default false,
  archived boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists activities_owner_slug_idx
  on activities (owner, slug)
  where slug is not null;

create index if not exists activities_owner_idx on activities (owner, sort_order);

create table if not exists pins (
  owner text not null,
  activity_id text not null references activities (id) on delete cascade,
  position integer not null,
  primary key (owner, activity_id)
);

create table if not exists blocks (
  id text primary key,
  owner text not null,
  activity_id text not null references activities (id),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  pause_ms integer not null default 0,
  intention text not null default '',
  target_minutes integer,
  source text not null default 'timer',
  created_at timestamptz not null default now()
);

create index if not exists blocks_owner_started_idx on blocks (owner, started_at desc);

create table if not exists active_timers (
  owner text primary key,
  activity_id text not null references activities (id),
  started_at timestamptz not null,
  accumulated_pause_ms integer not null default 0,
  paused_at timestamptz,
  target_minutes integer,
  intention text not null default '',
  updated_at timestamptz not null default now()
);
