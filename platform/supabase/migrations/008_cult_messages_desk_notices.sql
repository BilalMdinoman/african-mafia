-- Cult persistent chat + desk broadcast notices

create table if not exists public.cult_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id text not null default 'general',
  author_id uuid references auth.users (id) on delete set null,
  author_label text not null,
  body text not null default '',
  kind text not null default 'text' check (kind in ('text', 'grok', 'image', 'voice')),
  reply_to jsonb,
  grok_bullets jsonb,
  image_url text,
  reactions jsonb not null default '{}'::jsonb,
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_cult_messages_channel_time
  on public.cult_messages (channel_id, created_at desc)
  where deleted_at is null;

create table if not exists public.desk_broadcasts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.desk_broadcast_reads (
  broadcast_id uuid not null references public.desk_broadcasts (id) on delete cascade,
  member_id uuid not null references auth.users (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (broadcast_id, member_id)
);

alter table public.member_wallets
  add column if not exists is_primary boolean not null default false;

alter table public.cult_messages enable row level security;
alter table public.desk_broadcasts enable row level security;
alter table public.desk_broadcast_reads enable row level security;

create policy "Cult messages read cleared"
  on public.cult_messages for select
  to authenticated
  using (deleted_at is null and public.is_cleared_member());

create policy "Cult messages insert cleared"
  on public.cult_messages for insert
  to authenticated
  with check (public.is_cleared_member() and (author_id = auth.uid() or author_id is null));

create policy "Cult messages soft delete own"
  on public.cult_messages for update
  to authenticated
  using (public.is_cleared_member() and (author_id = auth.uid() or public.is_founder()))
  with check (public.is_cleared_member());

create policy "Desk broadcasts read cleared"
  on public.desk_broadcasts for select
  to authenticated
  using (public.is_cleared_member());

create policy "Desk broadcasts founder write"
  on public.desk_broadcasts for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

create policy "Broadcast reads own"
  on public.desk_broadcast_reads for all
  to authenticated
  using (member_id = auth.uid())
  with check (member_id = auth.uid());

do $$
begin
  alter publication supabase_realtime add table public.cult_messages;
exception
  when duplicate_object then null;
end $$;