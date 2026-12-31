import { admissionWindowOpen } from "@/lib/meetings/admission";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

type MeetingRow = {
  id: string;
  title: string;
  status: string;
  category: string;
  scheduled_start: string;
  scheduled_end: string;
  timezone: string;
  admission_opens_minutes_before: number;
  host_id: string;
};

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: meetings, error } = await supabase
    .from("meetings")
    .select(
      "id, title, status, category, scheduled_start, scheduled_end, timezone, admission_opens_minutes_before, host_id",
    )
    .in("status", ["scheduled", "live"])
    .order("scheduled_start", { ascending: true })
    .limit(30);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const rows = (meetings ?? []) as MeetingRow[];
  const hostIds = [...new Set(rows.map((m) => m.host_id))];
  const hostNames = new Map<string, string>();

  if (hostIds.length > 0) {
    const { data: hosts } = await supabase
      .from("profiles")
      .select("id, display_name")
      .in("id", hostIds);
    for (const h of hosts ?? []) {
      hostNames.set(h.id as string, (h.display_name as string) || "Host");
    }
  }

  const enriched = rows.map((m) => ({
    ...m,
    host_name: hostNames.get(m.host_id) ?? "Host",
    can_join: admissionWindowOpen(m),
  }));

  const live = enriched.find((m) => m.status === "live") ?? null;
  const upcoming = enriched.filter((m) => m.status === "scheduled");

  return NextResponse.json({ live, upcoming });
}