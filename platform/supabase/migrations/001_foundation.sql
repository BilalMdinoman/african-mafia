-- African Mafia foundation schema (Stage 3)

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role text not null default 'member' check (role in ('member', 'admin')),
  standing text not null default 'pending' check (standing in ('pending', 'cleared', 'suspended')),
  created_at timestamptz not null default now()
);

create table if not exists public.clearance_inquiries (
  id uuid primary key default gen_random_uuid(),
  handle text not null,
  focus text not null,
  note text,
  submitted_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'reviewing', 'closed'))
);

alter table public.profiles enable row level security;
alter table public.clearance_inquiries enable row level security;

drop policy if exists "Profiles readable by owner" on public.profiles;
create policy "Profiles readable by owner"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Profiles updatable by owner" on public.profiles;
create policy "Profiles updatable by owner"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "Clearance admin read" on public.clearance_inquiries;
create policy "Clearance admin read"
  on public.clearance_inquiries for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();