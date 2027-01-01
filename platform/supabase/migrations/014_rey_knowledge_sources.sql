alter table public.rey_config
  add column if not exists knowledge_wire boolean not null default true,
  add column if not exists knowledge_bagman boolean not null default true,
  add column if not exists knowledge_meetings boolean not null default true,
  add column if not exists knowledge_social boolean not null default true;