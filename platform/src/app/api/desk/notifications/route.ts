import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export type DeskNotificationItem = {
  id: string;
  kind: "meeting" | "house";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
};

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const items: DeskNotificationItem[] = [];

  const { data: meetings } = await supabase
    .from("meeting_notifications")
    .select("id, notification_type, payload, read_at, created_at, meeting_id")
    .eq("recipient_member_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  for (const row of meetings ?? []) {
    const payload = (row.payload ?? {}) as { title?: string; body?: string; message?: string };
    items.push({
      id: `meeting-${row.id}`,
      kind: "meeting",
      title: payload.title ?? row.notification_type ?? "Meeting",
      body: payload.body ?? payload.message ?? "House meeting update",
      createdAt: row.created_at,
      read: Boolean(row.read_at),
    });
  }

  const { data: broadcasts } = await supabase
    .from("desk_broadcasts")
    .select("id, title, body, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  const { data: reads } = await supabase
    .from("desk_broadcast_reads")
    .select("broadcast_id")
    .eq("member_id", user.id);

  const readSet = new Set((reads ?? []).map((r) => r.broadcast_id));

  for (const b of broadcasts ?? []) {
    items.push({
      id: `house-${b.id}`,
      kind: "house",
      title: b.title,
      body: b.body,
      createdAt: b.created_at,
      read: readSet.has(b.id),
    });
  }

  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json({
    notifications: items,
    unreadCount: items.filter((n) => !n.read).length,
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const json = await request.json().catch(() => ({}));
  const ids = Array.isArray(json.markRead) ? (json.markRead as string[]) : [];

  for (const id of ids) {
    if (id.startsWith("meeting-")) {
      const raw = id.replace("meeting-", "");
      await supabase
        .from("meeting_notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", raw)
        .eq("recipient_member_id", user.id);
    }
    if (id.startsWith("house-")) {
      const raw = id.replace("house-", "");
      await supabase.from("desk_broadcast_reads").upsert({
        broadcast_id: raw,
        member_id: user.id,
        read_at: new Date().toISOString(),
      });
    }
  }

  return NextResponse.json({ ok: true });
}