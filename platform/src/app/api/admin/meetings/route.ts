import { requireFounder } from "@/lib/auth/roles";
import { meetingPayloadSchema } from "@/lib/meetings/schemas";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const MEETING_LIST_SELECT =
  "id, title, status, category, scheduled_start, scheduled_end, timezone, host_id, admission_mode, member_visibility, created_at";

export async function GET() {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meetings")
    .select(MEETING_LIST_SELECT)
    .order("scheduled_start", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ meetings: data ?? [] });
}

export async function POST(request: Request) {
  let founder;
  try {
    founder = await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = meetingPayloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const start = new Date(parsed.data.scheduledStart).getTime();
  const end = new Date(parsed.data.scheduledEnd).getTime();
  if (end <= start) {
    return NextResponse.json({ error: "End must be after start" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meetings")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      category: parsed.data.category,
      status: parsed.data.status,
      host_id: parsed.data.hostId ?? founder.id,
      scheduled_start: parsed.data.scheduledStart,
      scheduled_end: parsed.data.scheduledEnd,
      timezone: parsed.data.timezone,
      admission_mode: parsed.data.admissionMode,
      member_visibility: parsed.data.memberVisibility,
      admission_opens_minutes_before: parsed.data.admissionOpensMinutesBefore,
      chat_enabled: parsed.data.chatEnabled,
      speaking_queue_enabled: parsed.data.speakingQueueEnabled,
      screen_share_enabled: parsed.data.screenShareEnabled,
      members_may_share_screen: parsed.data.membersMayShareScreen,
      guests_may_share_screen: parsed.data.guestsMayShareScreen,
      recording_enabled: parsed.data.recordingEnabled,
      open_discussion_mode: parsed.data.openDiscussionMode,
      created_by: founder.id,
    })
    .select("id, title, status, scheduled_start")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ meeting: data });
}