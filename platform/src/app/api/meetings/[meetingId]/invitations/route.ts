import { generateAccessToken, hashToken } from "@/lib/membership/refs";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

type Ctx = { params: Promise<{ meetingId: string }> };

export async function POST(request: Request, { params }: Ctx) {
  const { meetingId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const { data: meeting } = await supabase
    .from("meetings")
    .select("id, host_id")
    .eq("id", meetingId)
    .maybeSingle();

  if (!meeting) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isFounder = profile?.role === "founder";
  const isHost = meeting.host_id === user.id;
  if (!isFounder && !isHost) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = z
    .object({
      intendedName: z.string().max(120).optional(),
      intendedEmail: z.string().email().optional(),
      expiresInHours: z.number().int().min(1).max(168).default(72),
    })
    .safeParse(await request.json().catch(() => ({})));

  if (!body.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const rawToken = generateAccessToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + body.data.expiresInHours * 60 * 60 * 1000);

  const admin = createAdminClient();
  const { error } = await admin.from("meeting_invitations").insert({
    meeting_id: meetingId,
    token_hash: tokenHash,
    intended_name: body.data.intendedName ?? null,
    intended_email: body.data.intendedEmail ?? null,
    expires_at: expiresAt.toISOString(),
    usage_limit: 1,
    created_by: user.id,
    status: "active",
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000";
  const inviteUrl = `${base}/guest/meeting/${rawToken}`;

  return NextResponse.json({ inviteUrl, expiresAt: expiresAt.toISOString() });
}