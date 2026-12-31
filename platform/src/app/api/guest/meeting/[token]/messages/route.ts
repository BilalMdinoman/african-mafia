import { hashToken } from "@/lib/membership/refs";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const admin = createAdminClient();
  const tokenHash = hashToken(token);
  const { data: inv } = await admin
    .from("meeting_invitations")
    .select("meeting_id")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (!inv) return NextResponse.json({ error: "Invalid" }, { status: 404 });

  const { data } = await admin
    .from("meeting_messages")
    .select(
      "id, message, created_at, participant_id, meeting_participants(display_name, participant_type)",
    )
    .eq("meeting_id", inv.meeting_id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(200);

  return NextResponse.json({ messages: data ?? [] });
}

const postSchema = z.object({
  participantId: z.string().uuid(),
  guestId: z.string().uuid(),
  message: z.string().min(1).max(4000),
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

  const { error } = await admin.from("meeting_messages").insert({
    meeting_id: inv.meeting_id,
    participant_id: parsed.data.participantId,
    message: parsed.data.message.trim(),
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}