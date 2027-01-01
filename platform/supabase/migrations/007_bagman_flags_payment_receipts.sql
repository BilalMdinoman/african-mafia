-- Bagman desk flags (Night Wire → trade queue)
create table if not exists public.bagman_desk_flags (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.token_research_reports (id) on delete set null,
  token_asset_id uuid references public.token_assets (id) on delete set null,
  mint text not null,
  symbol text,
  flagged_by uuid not null references auth.users (id) on delete cascade,
  note text,
  status text not null default 'queued'
    check (status in ('queued', 'reviewed', 'dismissed', 'traded')),
  created_at timestamptz not null default now()
);

create index if not exists idx_bagman_desk_flags_status_created
  on public.bagman_desk_flags (status, created_at desc);

create index if not exists idx_bagman_desk_flags_mint_flagger
  on public.bagman_desk_flags (mint, flagged_by);

alter table public.bagman_desk_flags enable row level security;

create policy "Cleared members read desk flags"
  on public.bagman_desk_flags for select
  to authenticated
  using (public.is_cleared_member());

create policy "Cleared members insert own desk flags"
  on public.bagman_desk_flags for insert
  to authenticated
  with check (
    public.is_cleared_member()
    and flagged_by = auth.uid()
  );

-- Private payment receipt uploads (service role writes from submit-payment API)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-receipts',
  'payment-receipts',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']::text[]
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;