-- Night Wire intelligence: assets, research reports, ingest audit

create table if not exists public.token_assets (
  id uuid primary key default gen_random_uuid(),
  network text not null default 'solana' check (network = 'solana'),
  mint text not null,
  symbol text,
  name text,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (network, mint)
);

create table if not exists public.token_research_reports (
  id uuid primary key default gen_random_uuid(),
  token_asset_id uuid not null references public.token_assets (id) on delete cascade,
  provider text not null,
  provider_version text,
  external_id text,
  grade text not null check (grade in ('A', 'B', 'C', 'D')),
  desk text not null check (desk in ('BUY', 'WATCH', 'PASS')),
  ai_brief text not null,
  grade_note text,
  supporting_points jsonb not null default '[]'::jsonb,
  risk_points jsonb not null default '[]'::jsonb,
  security jsonb,
  confidence numeric,
  researched_at timestamptz not null,
  source_urls jsonb not null default '[]'::jsonb,
  market_snapshot jsonb,
  status text not null default 'active' check (status in ('active', 'superseded', 'rejected')),
  created_at timestamptz not null default now()
);

create unique index if not exists idx_token_research_reports_provider_external
  on public.token_research_reports (provider, external_id)
  where external_id is not null;

create index if not exists idx_token_research_reports_asset_time
  on public.token_research_reports (token_asset_id, researched_at desc);

create index if not exists idx_token_research_reports_active_time
  on public.token_research_reports (status, researched_at desc);

create table if not exists public.intelligence_ingest_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  external_id text,
  status text not null check (status in ('accepted', 'rejected', 'error')),
  error_message text,
  payload jsonb,
  report_id uuid references public.token_research_reports (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_intelligence_ingest_events_created
  on public.intelligence_ingest_events (created_at desc);

alter table public.token_assets enable row level security;
alter table public.token_research_reports enable row level security;
alter table public.intelligence_ingest_events enable row level security;

-- Cleared members read intelligence; writes only via service role (ingest API)
create policy "Token assets read cleared members"
  on public.token_assets for select
  to authenticated
  using (public.is_cleared_member());

create policy "Research reports read cleared members"
  on public.token_research_reports for select
  to authenticated
  using (status = 'active' and public.is_cleared_member());

create policy "Ingest events founder read"
  on public.intelligence_ingest_events for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'founder'
    )
  );