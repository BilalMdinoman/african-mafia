-- REY upgrades: admin model pick, auto-memory, tunable auto-join thresholds

alter table public.rey_config
  add column if not exists model_provider text not null default 'auto'
    check (model_provider in ('auto', 'groq', 'xai')),
  add column if not exists model_id text,
  add column if not exists model_temperature real not null default 0.55
    check (model_temperature >= 0 and model_temperature <= 1.5),
  add column if not exists auto_memory_enabled boolean not null default true,
  add column if not exists auto_memory_visibility text not null default 'house'
    check (auto_memory_visibility in ('house', 'founder_only')),
  add column if not exists auto_join_threshold_normal int not null default 5
    check (auto_join_threshold_normal between 1 and 12),
  add column if not exists auto_join_threshold_social int not null default 3
    check (auto_join_threshold_social between 1 and 12);

alter table public.rey_memories
  add column if not exists origin text not null default 'founder'
    check (origin in ('founder', 'auto'));

create index if not exists idx_rey_memories_origin_created
  on public.rey_memories (origin, created_at desc);

create index if not exists idx_rey_memories_source_msgs
  on public.rey_memories using gin (source_message_ids);