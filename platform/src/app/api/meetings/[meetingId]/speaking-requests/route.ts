import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

type Ctx = { params: Promise<{ meetingId: string }> };

export async function GET(request: Request, { params }: Ctx) {
  const { meetingId } = await params;
  const participantId = new URL(request.url).searchParams.get("participantId");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data: queue } = await admin
    .from("meeting_speaking_requests")
    .select("id, status, sequence_number, participant_id, meeting_participants(display_name, participant_type)")
    .eq("meeting_id", meetingId)
    .in("status", ["waiting", "approved"])
    .order("sequence_number", { ascending: true });

  let mine = null;
  if (participantId) {
    const { data } = await admin
      .from("meeting_speaking_requests")
      .select("id, status, sequence_number, request_number")
      .eq("meeting_id", meetingId)
      .eq("participant_id", participantId)
      .order("requested_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    mine = data;
  }

  const used = participantId
    ? (
        await admin
          .from("meeting_speaking_requests")
          .select("id", { count: "exact", head: true })
          .eq("meeting_id", meetingId)
          .eq("participant_id", participantId)
          .neq("status", "cancelled")
      ).count ?? 0
    : 0;

  return NextResponse.json({ queue: queue ?? [], mine, requestsUsed: used, maxRequests: 2 });
}

const postSchema = z.object({ participantId: z.string().uuid() });

export async function POST(request: Request, { params }: Ctx) {
  const { meetingId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const admin = createAdminClient();
  const { data: part } = await admin
    .from("meeting_participants")
    .select("id, member_id, meeting_id, speaking_requests_used")
    .eq("id", parsed.data.participantId)
    .maybeSingle();

  if (!part || part.meeting_id !== meetingId || part.member_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { count } = await admin
    .from("meeting_speaking_requests")
    .select("id", { count: "exact", head: true })
    .eq("meeting_id", meetingId)
    .eq("participant_id", parsed.data.participantId)
    .neq("status", "cancelled");

  if ((count ?? 0) >= 2) {
    return NextResponse.json({ error: "Maximum two speaking requests per meeting" }, { status: 400 });
  }

  const { data: waiting } = await admin
    .from("meeting_speaking_requests")
    .select("id")
    .eq("meeting_id", meetingId)
    .eq("participant_id", parsed.data.participantId)
    .eq("status", "waiting")
    .maybeSingle();

  if (waiting) {
    return NextResponse.json({ error: "You already have a waiting request" }, { status: 400 });
  }

  const requestNumber = (count ?? 0) + 1;
  const { data, error } = await admin
    .from("meeting_speaking_requests")
    .insert({
      meeting_id: meetingId,
      participant_id: parsed.data.participantId,
      request_number: requestNumber,
      status: "waiting",
    })
    .select("id, sequence_number, status")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await admin
    .from("meeting_participants")
    .update({ speaking_requests_used: requestNumber })
    .eq("id", parsed.data.participantId);

  return NextResponse.json({ request: data });
}