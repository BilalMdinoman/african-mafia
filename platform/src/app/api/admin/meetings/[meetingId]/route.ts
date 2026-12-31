import { requireFounder } from "@/lib/auth/roles";
import { meetingPatchSchema } from "@/lib/meetings/schemas";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const MEETING_SELECT =
  "id, title, description, category, status, host_id, scheduled_start, scheduled_end, timezone, admission_mode, member_visibility, admission_opens_minutes_before, chat_enabled, speaking_queue_enabled, screen_share_enabled, members_may_share_screen, guests_may_share_screen, recording_enabled, open_discussion_mode, livekit_room_name, cancelled_at, cancel_reason, created_at, updated_at";

type Ctx = { params: Promise<{ meetingId: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { meetingId } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meetings")
    .select(MEETING_SELECT)
    .eq("id", meetingId)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ meeting: data });
}

export async function PATCH(request: Request, { params }: Ctx) {
  let founder;
  try {
    founder = await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { meetingId } = await params;
  const parsed = meetingPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const body = parsed.data;
  if (body.scheduledStart && body.scheduledEnd) {
    if (new Date(body.scheduledEnd).getTime() <= new Date(body.scheduledStart).getTime()) {
      return NextResponse.json({ error: "End must be after start" }, { status: 400 });
    }
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.title !== undefined) patch.title = body.title;
  if (body.description !== undefined) patch.description = body.description ?? null;
  if (body.category !== undefined) patch.category = body.category;
  if (body.scheduledStart !== undefined) patch.scheduled_start = body.scheduledStart;
  if (body.scheduledEnd !== undefined) patch.scheduled_end = body.scheduledEnd;
  if (body.timezone !== undefined) patch.timezone = body.timezone;
  if (body.hostId !== undefined) patch.host_id = body.hostId;
  if (body.admissionMode !== undefined) patch.admission_mode = body.admissionMode;
  if (body.memberVisibility !== undefined) patch.member_visibility = body.memberVisibility;
  if (body.admissionOpensMinutesBefore !== undefined) {
    patch.admission_opens_minutes_before = body.admissionOpensMinutesBefore;
  }
  if (body.chatEnabled !== undefined) patch.chat_enabled = body.chatEnabled;
  if (body.speakingQueueEnabled !== undefined) patch.speaking_queue_enabled = body.speakingQueueEnabled;
  if (body.screenShareEnabled !== undefined) patch.screen_share_enabled = body.screenShareEnabled;
  if (body.membersMayShareScreen !== undefined) patch.members_may_share_screen = body.membersMayShareScreen;
  if (body.guestsMayShareScreen !== undefined) patch.guests_may_share_screen = body.guestsMayShareScreen;
  if (body.recordingEnabled !== undefined) patch.recording_enabled = body.recordingEnabled;
  if (body.openDiscussionMode !== undefined) patch.open_discussion_mode = body.openDiscussionMode;
  if (body.status !== undefined) {
    patch.status = body.status;
    if (body.status === "cancelled") {
      patch.cancelled_at = new Date().toISOString();
      patch.cancel_reason = body.cancelReason ?? null;
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meetings")
    .update(patch)
    .eq("id", meetingId)
    .select(MEETING_SELECT)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  void founder;
  return NextResponse.json({ meeting: data });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { meetingId } = await params;
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("meetings")
    .select("status")
    .eq("id", meetingId)
    .maybeSingle();

  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.status === "live") {
    return NextResponse.json({ error: "End live meeting before delete" }, { status: 400 });
  }

  const { error } = await supabase.from("meetings").delete().eq("id", meetingId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}