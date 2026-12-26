create table if not exists day_intentions (
  owner text not null,
  day_key text not null,
  activity_id text not null references activities (id) on delete cascade,
  position integer not null,
  created_at timestamptz not null default now(),
  primary key (owner, day_key, activity_id)
);

create index if not exists day_intentions_owner_day_idx on day_intentions (owner, day_key, position);

alter table blocks add column if not exists one_off_name text;
