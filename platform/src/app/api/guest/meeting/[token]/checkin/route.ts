import { randomUUID } from "node:crypto";
import { hashToken } from "@/lib/membership/refs";
import { guestLiveKitIdentity } from "@/lib/meetings/identities";
import { ensureGuestParticipant } from "@/lib/meetings/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

type Ctx = { params: Promise<{ token: string }> };

const schema = z.object({
  guestName: z.string().min(1).max(120),
  guestEmail: z.string().email().optional(),
});

export async function POST(request: Request, { params }: Ctx) {
  const { token } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const admin = createAdminClient();
  const tokenHash = hashToken(token);
  const { data: inv } = await admin
    .from("meeting_invitations")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!inv || inv.status !== "active") {
    return NextResponse.json({ error: "Invalid invitation" }, { status: 404 });
  }
  if (new Date(inv.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "Invitation expired" }, { status: 410 });
  }

  const guestRowId = randomUUID();
  const guestIdentity = guestLiveKitIdentity(guestRowId);

  const { data: guest, error: gErr } = await admin
    .from("meeting_guests")
    .insert({
      id: guestRowId,
      meeting_id: inv.meeting_id,
      invitation_id: inv.id,
      guest_name: parsed.data.guestName.trim(),
      guest_email: parsed.data.guestEmail ?? inv.intended_email,
      guest_identity: guestIdentity,
      access_status: "checked_in",
    })
    .select("id, guest_name")
    .single();

  if (gErr) return NextResponse.json({ error: gErr.message }, { status: 400 });

  await admin
    .from("meeting_invitations")
    .update({ usage_count: inv.usage_count + 1, status: inv.usage_count + 1 >= inv.usage_limit ? "exhausted" : "active" })
    .eq("id", inv.id);

  const participantId = await ensureGuestParticipant({
    meetingId: inv.meeting_id,
    guestId: guest.id,
    displayName: guest.guest_name,
  });

  return NextResponse.json({
    participantId,
    displayName: guest.guest_name,
    meetingId: inv.meeting_id,
    participantType: "guest" as const,
    guestId: guest.id,
  });
}