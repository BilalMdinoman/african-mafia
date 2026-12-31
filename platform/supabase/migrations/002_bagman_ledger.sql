-- Bagman ledger foundation (positions, events, prefs, risk config)

create table if not exists public.bagman_user_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_currency text not null default 'NGN' check (display_currency in ('NGN', 'USD')),
  updated_at timestamptz not null default now()
);

create table if not exists public.bagman_positions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references auth.users (id) on delete cascade,
  token_name text not null,
  ticker text not null,
  mint text not null,
  pair text not null,
  side text not null check (side in ('LONG', 'SHORT')),
  status text not null check (status in ('OPEN', 'PARTIAL', 'CLOSED')),
  size_native text,
  qty_total numeric not null,
  qty_remaining numeric not null,
  entry_price_usd numeric not null,
  mark_price_usd numeric,
  cost_basis_usd numeric not null,
  remaining_cost_basis_usd numeric not null,
  realised_pnl_usd numeric not null default 0,
  fees_usd numeric not null default 0,
  verification text not null check (
    verification in ('ON_CHAIN_VERIFIED', 'PARTIALLY_VERIFIED', 'MANUALLY_REPORTED')
  ),
  org_share boolean not null default false,
  wallet_pubkey text,
  trade_notes text,
  stop_note text,
  opened_at timestamptz not null,
  mark_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bagman_position_events (
  id uuid primary key default gen_random_uuid(),
  position_id uuid not null references public.bagman_positions (id) on delete cascade,
  kind text not null check (kind in ('BUY', 'SELL', 'TRANSFER')),
  qty numeric not null,
  price_usd numeric not null,
  fee_usd numeric not null default 0,
  tx_signature text,
  explorer_url text,
  occurred_at timestamptz not null
);

create table if not exists public.desk_risk_rules (
  id smallint primary key default 1 check (id = 1),
  max_open_positions int,
  max_daily_loss_usd numeric,
  evaluated_at timestamptz,
  status text check (status in ('CLEAR', 'WARNING', 'BREACH')),
  notes text
);

alter table public.bagman_user_prefs enable row level security;
alter table public.bagman_positions enable row level security;
alter table public.bagman_position_events enable row level security;
alter table public.desk_risk_rules enable row level security;

create policy "Prefs owner"
  on public.bagman_user_prefs for all
  using (auth.uid() = user_id);

create policy "Positions owner read"
  on public.bagman_positions for select
  using (auth.uid() = member_id);

create policy "Positions org share read"
  on public.bagman_positions for select
  using (org_share = true);

create policy "Events via position"
  on public.bagman_position_events for select
  using (
    exists (
      select 1 from public.bagman_positions p
      where p.id = position_id
        and (p.member_id = auth.uid() or p.org_share = true)
    )
  );

create policy "Risk read cleared"
  on public.desk_risk_rules for select
  using (auth.uid() is not null);