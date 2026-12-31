import { hashToken } from "@/lib/membership/refs";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const admin = createAdminClient();
  const tokenHash = hashToken(token);

  const { data: inv } = await admin
    .from("meeting_invitations")
    .select("id, meeting_id, intended_name, expires_at, status, usage_limit, usage_count")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!inv || inv.status !== "active") {
    return NextResponse.json({ error: "Invalid invitation" }, { status: 404 });
  }
  if (new Date(inv.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "Invitation expired" }, { status: 410 });
  }
  if (inv.usage_count >= inv.usage_limit) {
    return NextResponse.json({ error: "Invitation already used" }, { status: 410 });
  }

  const { data: meeting } = await admin
    .from("meetings")
    .select(
      "id, title, description, scheduled_start, timezone, status, admission_mode, chat_enabled, speaking_queue_enabled",
    )
    .eq("id", inv.meeting_id)
    .maybeSingle();

  if (!meeting || meeting.status === "cancelled") {
    return NextResponse.json({ error: "Meeting not available" }, { status: 404 });
  }

  return NextResponse.json({
    invitation: { intendedName: inv.intended_name },
    meeting,
  });
}