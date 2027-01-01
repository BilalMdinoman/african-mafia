import { createAdminClient } from "@/lib/supabase/admin";

function wireActiveCap(): number {
  const raw = process.env.WIRE_ACTIVE_TOKEN_CAP ?? "20";
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : 20;
}

/** Keep newest N active wire tokens; older mints leave the Night Wire list (reports archived as superseded). */
export async function pruneWireActiveTokens(): Promise<{ pruned: number; cap: number }> {
  const cap = wireActiveCap();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("token_research_reports")
    .select("id, researched_at")
    .eq("status", "active")
    .order("researched_at", { ascending: false });

  if (error || !data?.length) return { pruned: 0, cap };

  const toDrop = data.slice(cap);
  if (toDrop.length === 0) return { pruned: 0, cap };

  const ids = toDrop.map((r) => r.id);
  await admin.from("token_research_reports").update({ status: "superseded" }).in("id", ids);

  return { pruned: ids.length, cap };
}