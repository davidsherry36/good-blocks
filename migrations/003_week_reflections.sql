create table if not exists week_reflections (
  owner text not null,
  week_start text not null,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (owner, week_start)
);
