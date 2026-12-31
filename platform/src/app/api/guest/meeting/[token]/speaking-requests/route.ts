import { hashToken } from "@/lib/membership/refs";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(request: Request, { params }: Ctx) {
  const { token } = await params;
  const participantId = new URL(request.url).searchParams.get("participantId");
  const admin = createAdminClient();
  const tokenHash = hashToken(token);
  const { data: inv } = await admin
    .from("meeting_invitations")
    .select("meeting_id")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (!inv) return NextResponse.json({ error: "Invalid" }, { status: 404 });

  let mine = null;
  if (participantId) {
    const { data } = await admin
      .from("meeting_speaking_requests")
      .select("id, status, sequence_number, request_number")
      .eq("meeting_id", inv.meeting_id)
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
          .eq("meeting_id", inv.meeting_id)
          .eq("participant_id", participantId)
          .neq("status", "cancelled")
      ).count ?? 0
    : 0;

  return NextResponse.json({ mine, requestsUsed: used, maxRequests: 2 });
}

const postSchema = z.object({
  participantId: z.string().uuid(),
  guestId: z.string().uuid(),
});

export async function POST(request: Request, { params }: Ctx) {
  const { token } = await params;
  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const admin = createAdminClient();
  const tokenHash = hashToken(token);
  const { data: inv } = await admin
    .from("meeting_invitations")
    .select("meeting_id")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (!inv) return NextResponse.json({ error: "Invalid" }, { status: 404 });

  const { data: part } = await admin
    .from("meeting_participants")
    .select("id, guest_id, meeting_id")
    .eq("id", parsed.data.participantId)
    .eq("guest_id", parsed.data.guestId)
    .maybeSingle();

  if (!part || part.meeting_id !== inv.meeting_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { count } = await admin
    .from("meeting_speaking_requests")
    .select("id", { count: "exact", head: true })
    .eq("meeting_id", inv.meeting_id)
    .eq("participant_id", parsed.data.participantId)
    .neq("status", "cancelled");

  if ((count ?? 0) >= 2) {
    return NextResponse.json({ error: "Maximum two speaking requests per meeting" }, { status: 400 });
  }

  const { data: waiting } = await admin
    .from("meeting_speaking_requests")
    .select("id")
    .eq("meeting_id", inv.meeting_id)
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
      meeting_id: inv.meeting_id,
      participant_id: parsed.data.participantId,
      request_number: requestNumber,
      status: "waiting",
    })
    .select("id, sequence_number, status")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ request: data });
}