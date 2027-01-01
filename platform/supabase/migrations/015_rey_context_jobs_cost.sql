create table if not exists public.rey_channel_summaries (
  channel_id text primary key,
  summary text not null,
  through_created_at timestamptz not null,
  message_count int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.rey_invoke_jobs (
  id uuid primary key default gen_random_uuid(),
  channel_id text not null,
  trigger_message_id uuid,
  trigger_type text not null default 'mention',
  viewer_id uuid not null references auth.users (id) on delete cascade,
  question text not null,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'done', 'failed')),
  bullets jsonb,
  rey_message_id uuid,
  error text,
  latency_ms int,
  estimated_input_tokens int,
  estimated_output_tokens int,
  estimated_cost_usd numeric(12, 6),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_rey_invoke_jobs_status_created
  on public.rey_invoke_jobs (status, created_at desc);

alter table public.rey_participation_log
  add column if not exists estimated_input_tokens int,
  add column if not exists estimated_output_tokens int,
  add column if not exists estimated_cost_usd numeric(12, 6);

alter table public.rey_channel_summaries enable row level security;
alter table public.rey_invoke_jobs enable row level security;

create policy "Rey summaries founder"
  on public.rey_channel_summaries for select
  to authenticated
  using (public.is_founder());

create policy "Rey jobs read own or founder"
  on public.rey_invoke_jobs for select
  to authenticated
  using (viewer_id = auth.uid() or public.is_founder());