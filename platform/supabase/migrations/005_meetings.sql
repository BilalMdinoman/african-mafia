-- African Mafia Meetings (LiveKit-backed)

create extension if not exists "pgcrypto";

-- ---- Meetings ----
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null default 'general'
    check (category in (
      'general',
      'business',
      'guest_speaker',
      'educational',
      'private',
      'workshop'
    )),
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'live', 'completed', 'cancelled')),
  host_id uuid not null references auth.users (id),
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  timezone text not null default 'Africa/Lagos',
  admission_mode text not null default 'direct'
    check (admission_mode in ('direct', 'host_approval')),
  member_visibility text not null default 'all_cleared'
    check (member_visibility in ('all_cleared', 'roster_only', 'founder_only')),
  admission_opens_minutes_before int not null default 15 check (admission_opens_minutes_before >= 0),
  livekit_room_name text unique,
  chat_enabled boolean not null default true,
  speaking_queue_enabled boolean not null default true,
  screen_share_enabled boolean not null default false,
  members_may_share_screen boolean not null default false,
  guests_may_share_screen boolean not null default false,
  recording_enabled boolean not null default false,
  open_discussion_mode boolean not null default false,
  created_by uuid not null references auth.users (id),
  cancelled_at timestamptz,
  cancel_reason text,
  actual_start timestamptz,
  actual_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_meetings_status_start on public.meetings (status, scheduled_start);
create index if not exists idx_meetings_host on public.meetings (host_id);

create table if not exists public.meeting_moderators (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  member_id uuid not null references auth.users (id) on delete cascade,
  assigned_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (meeting_id, member_id)
);

create table if not exists public.meeting_member_roster (
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  member_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (meeting_id, member_id)
);

-- ---- Guest invitations ----
create table if not exists public.meeting_invitations (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  token_hash text not null unique,
  intended_name text,
  intended_email text,
  expires_at timestamptz not null,
  usage_limit int not null default 1 check (usage_limit > 0),
  usage_count int not null default 0 check (usage_count >= 0),
  status text not null default 'active'
    check (status in ('active', 'revoked', 'expired', 'exhausted')),
  revoked_at timestamptz,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create index if not exists idx_meeting_invitations_meeting on public.meeting_invitations (meeting_id);

create table if not exists public.meeting_guests (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  invitation_id uuid references public.meeting_invitations (id) on delete set null,
  guest_name text not null,
  guest_email text,
  profile_image_path text,
  guest_identity text not null unique,
  checked_in_at timestamptz not null default now(),
  access_status text not null default 'checked_in'
    check (access_status in ('checked_in', 'admitted', 'rejected', 'removed', 'expired'))
);

create index if not exists idx_meeting_guests_meeting on public.meeting_guests (meeting_id);

-- ---- Participants & attendance ----
create table if not exists public.meeting_participants (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  participant_type text not null check (participant_type in ('member', 'guest')),
  member_id uuid references auth.users (id) on delete set null,
  guest_id uuid references public.meeting_guests (id) on delete set null,
  display_name text not null,
  livekit_identity text not null,
  joined_at timestamptz,
  left_at timestamptz,
  attendance_duration interval,
  admission_status text not null default 'pending'
    check (admission_status in ('pending', 'waiting', 'admitted', 'rejected', 'removed')),
  connection_status text not null default 'offline'
    check (connection_status in ('offline', 'waiting', 'connected', 'reconnecting')),
  speaking_requests_used int not null default 0 check (speaking_requests_used >= 0),
  chat_restricted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (participant_type = 'member' and member_id is not null and guest_id is null)
    or (participant_type = 'guest' and guest_id is not null and member_id is null)
  )
);

create unique index if not exists idx_meeting_participants_member_active
  on public.meeting_participants (meeting_id, member_id)
  where member_id is not null and left_at is null;

create unique index if not exists idx_meeting_participants_guest
  on public.meeting_participants (meeting_id, guest_id)
  where guest_id is not null;

create index if not exists idx_meeting_participants_meeting on public.meeting_participants (meeting_id);

create table if not exists public.meeting_attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  participant_id uuid not null references public.meeting_participants (id) on delete cascade,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  duration_seconds int,
  created_at timestamptz not null default now()
);

create index if not exists idx_meeting_attendance_meeting on public.meeting_attendance_sessions (meeting_id);

-- ---- Speaking queue ----
create table if not exists public.meeting_speaking_requests (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  participant_id uuid not null references public.meeting_participants (id) on delete cascade,
  sequence_number bigint generated always as identity,
  request_number int not null check (request_number in (1, 2)),
  status text not null default 'waiting'
    check (status in ('waiting', 'approved', 'rejected', 'skipped', 'cancelled', 'completed')),
  requested_at timestamptz not null default now(),
  decided_by uuid references auth.users (id),
  decided_at timestamptz,
  speaking_started_at timestamptz,
  speaking_ended_at timestamptz
);

create index if not exists idx_meeting_speaking_meeting_seq on public.meeting_speaking_requests (meeting_id, sequence_number);
create index if not exists idx_meeting_speaking_participant on public.meeting_speaking_requests (participant_id);

create table if not exists public.meeting_active_speakers (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  participant_id uuid not null references public.meeting_participants (id) on delete cascade,
  granted_by uuid references auth.users (id),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  status text not null default 'active' check (status in ('active', 'ended', 'revoked')),
  unique (meeting_id, participant_id)
);

create unique index if not exists idx_meeting_one_audience_speaker
  on public.meeting_active_speakers (meeting_id)
  where status = 'active';

-- ---- Chat ----
create table if not exists public.meeting_messages (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  participant_id uuid not null references public.meeting_participants (id) on delete cascade,
  message text not null check (char_length(message) <= 4000),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id)
);

create index if not exists idx_meeting_messages_meeting_created on public.meeting_messages (meeting_id, created_at);

-- ---- Recording metadata ----
create table if not exists public.meeting_recordings (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  recording_status text not null default 'disabled'
    check (recording_status in ('disabled', 'pending', 'recording', 'completed', 'failed', 'deleted')),
  storage_path text,
  started_at timestamptz,
  ended_at timestamptz,
  retention_until timestamptz,
  created_at timestamptz not null default now()
);

-- ---- Audit-style events ----
create table if not exists public.meeting_events (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  actor_participant_id uuid references public.meeting_participants (id) on delete set null,
  actor_member_id uuid references auth.users (id) on delete set null,
  event_type text not null,
  target_participant_id uuid references public.meeting_participants (id) on delete set null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_meeting_events_meeting on public.meeting_events (meeting_id, created_at);

create table if not exists public.meeting_notifications (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references public.meetings (id) on delete cascade,
  recipient_member_id uuid references auth.users (id) on delete cascade,
  notification_type text not null,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_meeting_notifications_recipient on public.meeting_notifications (recipient_member_id, read_at);

-- ---- Helpers ----
create or replace function public.is_meeting_moderator(p_meeting_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.meetings m
    where m.id = p_meeting_id
      and (
        m.host_id = auth.uid()
        or public.is_founder()
        or exists (
          select 1 from public.meeting_moderators mm
          where mm.meeting_id = p_meeting_id and mm.member_id = auth.uid()
        )
      )
  );
$$;

create or replace function public.can_member_view_meeting(p_meeting_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.meetings m
    where m.id = p_meeting_id
      and m.status in ('scheduled', 'live', 'completed')
      and (
        public.is_founder()
        or m.host_id = auth.uid()
        or exists (
          select 1 from public.meeting_moderators mm
          where mm.meeting_id = p_meeting_id and mm.member_id = auth.uid()
        )
        or (
          m.member_visibility = 'all_cleared'
          and public.is_cleared_member()
        )
        or (
          m.member_visibility = 'roster_only'
          and exists (
            select 1 from public.meeting_member_roster r
            where r.meeting_id = p_meeting_id and r.member_id = auth.uid()
          )
        )
      )
  );
$$;

-- ---- RLS: meetings tables use service role for guest flows; members read via policies ----
alter table public.meetings enable row level security;
alter table public.meeting_moderators enable row level security;
alter table public.meeting_member_roster enable row level security;
alter table public.meeting_invitations enable row level security;
alter table public.meeting_guests enable row level security;
alter table public.meeting_participants enable row level security;
alter table public.meeting_attendance_sessions enable row level security;
alter table public.meeting_speaking_requests enable row level security;
alter table public.meeting_active_speakers enable row level security;
alter table public.meeting_messages enable row level security;
alter table public.meeting_recordings enable row level security;
alter table public.meeting_events enable row level security;
alter table public.meeting_notifications enable row level security;

create policy "Meetings visible to authorised members"
  on public.meetings for select
  to authenticated
  using (public.can_member_view_meeting(id) or public.is_founder());

create policy "Meetings founder manage"
  on public.meetings for all
  to authenticated
  using (public.is_founder() or host_id = auth.uid())
  with check (public.is_founder() or host_id = auth.uid());

create policy "Meeting moderators read"
  on public.meeting_moderators for select
  to authenticated
  using (public.can_member_view_meeting(meeting_id) or public.is_founder());

create policy "Meeting moderators manage"
  on public.meeting_moderators for all
  to authenticated
  using (public.is_meeting_moderator(meeting_id))
  with check (public.is_meeting_moderator(meeting_id));

create policy "Meeting roster read"
  on public.meeting_member_roster for select
  to authenticated
  using (public.can_member_view_meeting(meeting_id) or public.is_founder());

create policy "Meeting roster manage"
  on public.meeting_member_roster for all
  to authenticated
  using (public.is_meeting_moderator(meeting_id))
  with check (public.is_meeting_moderator(meeting_id));

create policy "Meeting invitations moderator"
  on public.meeting_invitations for all
  to authenticated
  using (public.is_meeting_moderator(meeting_id))
  with check (public.is_meeting_moderator(meeting_id));

create policy "Meeting participants member read own meeting"
  on public.meeting_participants for select
  to authenticated
  using (
    public.is_meeting_moderator(meeting_id)
    or member_id = auth.uid()
    or public.can_member_view_meeting(meeting_id)
  );

create policy "Meeting messages read admitted"
  on public.meeting_messages for select
  to authenticated
  using (
    exists (
      select 1 from public.meeting_participants p
      where p.id = participant_id
        and p.meeting_id = meeting_messages.meeting_id
        and p.admission_status = 'admitted'
    )
    and deleted_at is null
  );

create policy "Meeting notifications recipient"
  on public.meeting_notifications for select
  to authenticated
  using (recipient_member_id = auth.uid() or public.is_founder());

create policy "Meeting notifications recipient update"
  on public.meeting_notifications for update
  to authenticated
  using (recipient_member_id = auth.uid())
  with check (recipient_member_id = auth.uid());

create policy "Meeting recordings moderator read"
  on public.meeting_recordings for select
  to authenticated
  using (public.is_meeting_moderator(meeting_id) or public.is_founder());