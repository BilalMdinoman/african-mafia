import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

type Ctx = { params: Promise<{ meetingId: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { meetingId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("meeting_messages")
    .select(
      "id, message, created_at, participant_id, meeting_participants(display_name, participant_type, member_id)",
    )
    .eq("meeting_id", meetingId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ messages: data ?? [] });
}

const postSchema = z.object({
  participantId: z.string().uuid(),
  message: z.string().min(1).max(4000),
});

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
    .select("id, member_id, meeting_id")
    .eq("id", parsed.data.participantId)
    .maybeSingle();

  if (!part || part.meeting_id !== meetingId || part.member_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await admin
    .from("meeting_messages")
    .insert({
      meeting_id: meetingId,
      participant_id: parsed.data.participantId,
      message: parsed.data.message.trim(),
    })
    .select("id, created_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, id: data.id });
}