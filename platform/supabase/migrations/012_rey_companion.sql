-- REY House Companion: config, memory, participation log

create table if not exists public.rey_config (
  id smallint primary key default 1 check (id = 1),
  enabled boolean not null default true,
  participation_mode text not null default 'quiet'
    check (participation_mode in ('quiet', 'normal', 'social')),
  cooldown_seconds int not null default 90,
  auto_max_per_channel_hour int not null default 6,
  personality_notes text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

insert into public.rey_config (id) values (1) on conflict (id) do nothing;

create table if not exists public.rey_memories (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('house', 'channel')),
  channel_id text,
  summary text not null,
  tags text[] not null default '{}',
  source_message_ids uuid[],
  visibility text not null default 'house' check (visibility in ('house', 'founder_only')),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

create index if not exists idx_rey_memories_scope_channel
  on public.rey_memories (scope, channel_id, created_at desc);

create table if not exists public.rey_participation_log (
  id uuid primary key default gen_random_uuid(),
  channel_id text not null,
  trigger_type text not null,
  trigger_message_id uuid,
  rey_message_id uuid,
  latency_ms int,
  ok boolean not null default true,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists idx_rey_participation_channel_time
  on public.rey_participation_log (channel_id, created_at desc);

alter table public.rey_config enable row level security;
alter table public.rey_memories enable row level security;
alter table public.rey_participation_log enable row level security;

create policy "Rey config founder"
  on public.rey_config for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

create policy "Rey config read cleared"
  on public.rey_config for select
  to authenticated
  using (public.is_cleared_member());

create policy "Rey memories read cleared"
  on public.rey_memories for select
  to authenticated
  using (
    public.is_cleared_member()
    and (visibility = 'house' or public.is_founder())
  );

create policy "Rey memories founder write"
  on public.rey_memories for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

create policy "Rey participation log founder"
  on public.rey_participation_log for select
  to authenticated
  using (public.is_founder());

create policy "Rey participation log service insert"
  on public.rey_participation_log for insert
  to authenticated
  with check (public.is_cleared_member());