create table if not exists phrase_aliases (
  owner text not null,
  phrase text not null,
  activity_id text not null references activities (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner, phrase)
);

create index if not exists phrase_aliases_owner_idx on phrase_aliases (owner);
