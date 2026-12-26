create table if not exists app_keys (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

create table if not exists ticktick_connections (
  owner text primary key,
  user_id text,
  access_token_enc text not null,
  refresh_token_enc text,
  source text not null default 'token',
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists ticktick_oauth_states (
  state text primary key,
  owner text not null,
  created_at timestamptz not null default now()
);

create table if not exists ticktick_mock_done (
  owner text not null,
  task_id text not null,
  completed_at timestamptz not null default now(),
  primary key (owner, task_id)
);

alter table blocks add column if not exists ticktick_task_id text;
alter table blocks add column if not exists ticktick_project_id text;
alter table blocks add column if not exists ticktick_title text;
alter table blocks add column if not exists ticktick_completed boolean not null default false;

alter table active_timers add column if not exists ticktick_task_id text;
alter table active_timers add column if not exists ticktick_project_id text;
alter table active_timers add column if not exists ticktick_title text;
