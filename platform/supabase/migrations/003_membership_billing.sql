-- African Mafia — membership, manual payments, settings (Phase 2+)

create extension if not exists "pgcrypto";

-- ---- Profiles extension ----
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('member', 'admin', 'founder'));

alter table public.profiles
  add column if not exists username text unique,
  add column if not exists avatar_path text,
  add column if not exists contact_phone text,
  add column if not exists membership_number text unique,
  add column if not exists membership_started_at timestamptz;

create or replace function public.is_founder()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'founder'
  );
$$;

create or replace function public.is_cleared_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.standing in ('cleared')
      and p.role in ('member', 'admin', 'founder')
  );
$$;

-- ---- Member settings (theme, prefs) ----
create table if not exists public.member_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  desk_theme text not null default 'desk-emerald'
    check (desk_theme in ('mafia-gold', 'desk-emerald', 'midnight-cobalt', 'stealth-monochrome')),
  color_mode text not null default 'dark' check (color_mode in ('dark', 'light', 'system')),
  default_currency text not null default 'NGN' check (default_currency in ('NGN', 'USD')),
  default_bagman_scope text not null default 'organisation'
    check (default_bagman_scope in ('organisation', 'personal')),
  timezone text not null default 'Africa/Lagos',
  updated_at timestamptz not null default now()
);

-- ---- Wallets (public addresses only) ----
create table if not exists public.member_wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  pubkey text not null,
  monitoring_paused boolean not null default false,
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, pubkey)
);

-- ---- Plans & platform billing config ----
create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  initiation_fee_ngn numeric,
  monthly_fee_ngn numeric,
  initiation_fee_usd numeric,
  monthly_fee_usd numeric,
  duration_days int not null default 30,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_platform_config (
  id smallint primary key default 1 check (id = 1),
  grace_period_days int not null default 7,
  opay_account_name text not null default 'Bilal Muhammad Iliyas',
  opay_account_number text not null default '8154737749',
  crypto_enabled boolean not null default false,
  crypto_asset text,
  crypto_network text,
  crypto_address text,
  updated_at timestamptz not null default now()
);

insert into public.membership_plans (name, initiation_fee_ngn, monthly_fee_ngn, initiation_fee_usd, monthly_fee_usd)
select 'House Membership', 10000, 5000, null, null
where not exists (select 1 from public.membership_plans where name = 'House Membership');

insert into public.billing_platform_config (id) values (1)
on conflict (id) do nothing;

-- ---- Applications (no auth user yet) ----
create table if not exists public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  application_reference text not null unique,
  access_token_hash text not null,
  full_name text not null,
  email text not null,
  contact text,
  plan_id uuid references public.membership_plans (id),
  currency text not null check (currency in ('NGN', 'USD')),
  payment_method text not null check (payment_method in ('opay_ngn', 'crypto_usd')),
  status text not null default 'application_submitted'
    check (status in (
      'application_submitted',
      'awaiting_payment',
      'payment_submitted',
      'pending_verification',
      'additional_evidence_required',
      'payment_approved',
      'payment_rejected',
      'invitation_sent',
      'membership_active',
      'membership_expired'
    )),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists idx_membership_applications_email on public.membership_applications (email);
create index if not exists idx_membership_applications_status on public.membership_applications (status);

-- ---- Invoices ----
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_reference text not null unique,
  application_id uuid references public.membership_applications (id) on delete set null,
  member_id uuid references auth.users (id) on delete set null,
  plan_id uuid references public.membership_plans (id),
  invoice_type text not null check (invoice_type in ('initiation', 'renewal')),
  amount numeric not null,
  currency text not null check (currency in ('NGN', 'USD')),
  payment_method text not null check (payment_method in ('opay_ngn', 'crypto_usd')),
  status text not null default 'issued'
    check (status in ('issued', 'paid', 'cancelled', 'expired')),
  issued_at timestamptz not null default now(),
  expires_at timestamptz
);

create unique index if not exists idx_invoices_one_pending_per_app
  on public.invoices (application_id)
  where status = 'issued' and application_id is not null;

-- ---- Payment submissions (evidence) ----
create table if not exists public.payment_submissions (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  sender_name text,
  transaction_reference text,
  transaction_hash text,
  blockchain_network text,
  asset text,
  amount numeric not null,
  payment_date date,
  receipt_storage_path text,
  status text not null default 'payment_submitted'
    check (status in (
      'payment_submitted',
      'pending_verification',
      'additional_evidence_required',
      'approved',
      'rejected'
    )),
  rejection_reason text,
  idempotency_key text unique,
  submitted_at timestamptz not null default now()
);

-- ---- Verified payments ----
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id),
  payment_submission_id uuid unique references public.payment_submissions (id),
  amount numeric not null,
  currency text not null,
  payment_method text not null,
  verification_status text not null default 'verified'
    check (verification_status in ('verified', 'refunded')),
  verified_by uuid references auth.users (id),
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ---- Subscriptions ----
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid references public.membership_plans (id),
  status text not null default 'active'
    check (status in ('active', 'grace', 'expired', 'complimentary', 'suspended')),
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  last_payment_id uuid references public.payments (id),
  complimentary_note text,
  complimentary_granted_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_member on public.subscriptions (member_id);

-- ---- Invitations ----
create table if not exists public.account_invitations (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.membership_applications (id),
  email text not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---- Audit log ----
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id),
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ---- Provider events (future webhooks; manual for now) ----
create table if not exists public.payment_provider_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  external_id text,
  payload jsonb not null default '{}',
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, external_id)
);

-- RLS
alter table public.member_settings enable row level security;
alter table public.member_wallets enable row level security;
alter table public.membership_plans enable row level security;
alter table public.billing_platform_config enable row level security;
alter table public.membership_applications enable row level security;
alter table public.invoices enable row level security;
alter table public.payment_submissions enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.account_invitations enable row level security;
alter table public.audit_logs enable row level security;
alter table public.payment_provider_events enable row level security;

-- Profiles: founder read all
drop policy if exists "Profiles founder read all" on public.profiles;
create policy "Profiles founder read all"
  on public.profiles for select
  using (public.is_founder() or auth.uid() = id);

drop policy if exists "Profiles founder update" on public.profiles;
create policy "Profiles founder update"
  on public.profiles for update
  using (public.is_founder() or auth.uid() = id);

create policy "Member settings owner"
  on public.member_settings for all
  using (auth.uid() = user_id);

create policy "Member wallets owner"
  on public.member_wallets for all
  using (auth.uid() = user_id);

create policy "Plans read active"
  on public.membership_plans for select
  using (is_active = true or public.is_founder());

create policy "Billing config founder"
  on public.billing_platform_config for all
  using (public.is_founder());

create policy "Applications founder all"
  on public.membership_applications for all
  using (public.is_founder());

create policy "Invoices member read own"
  on public.invoices for select
  using (member_id = auth.uid() or public.is_founder());

create policy "Invoices founder write"
  on public.invoices for all
  using (public.is_founder());

create policy "Payment submissions founder"
  on public.payment_submissions for all
  using (public.is_founder());

create policy "Payments founder"
  on public.payments for all
  using (public.is_founder());

create policy "Payments member read own"
  on public.payments for select
  using (
    exists (
      select 1 from public.invoices i
      where i.id = invoice_id and i.member_id = auth.uid()
    )
  );

create policy "Subscriptions member read own"
  on public.subscriptions for select
  using (member_id = auth.uid() or public.is_founder());

create policy "Subscriptions founder write"
  on public.subscriptions for all
  using (public.is_founder());

create policy "Invitations founder"
  on public.account_invitations for all
  using (public.is_founder());

create policy "Audit founder"
  on public.audit_logs for select
  using (public.is_founder());

create policy "Audit founder insert"
  on public.audit_logs for insert
  with check (public.is_founder() or actor_id = auth.uid());

create policy "Provider events founder"
  on public.payment_provider_events for all
  using (public.is_founder());