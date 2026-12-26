create table if not exists coach_cache (
  owner text not null,
  cache_key text not null,
  payload text not null,
  created_at timestamptz not null default now(),
  primary key (owner, cache_key)
);
