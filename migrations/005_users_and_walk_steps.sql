create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null default '',
  password_hash text not null,
  is_owner boolean not null default false,
  api_token_hash text,
  auto_track_walk_steps boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists users_owner_uidx on users (is_owner) where is_owner;

create table if not exists sessions (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_idx on sessions (user_id);
create index if not exists sessions_expires_idx on sessions (expires_at);

alter table blocks add column if not exists steps integer;
alter table blocks add column if not exists user_id text;
alter table activities add column if not exists user_id text;
alter table pins add column if not exists user_id text;
alter table active_timers add column if not exists user_id text;
alter table week_reflections add column if not exists user_id text;
alter table profiles add column if not exists user_id text;

create index if not exists blocks_user_started_idx on blocks (user_id, started_at desc);
create index if not exists activities_user_idx on activities (user_id, sort_order);
