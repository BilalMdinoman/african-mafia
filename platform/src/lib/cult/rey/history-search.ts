import type { CultRow } from "@/lib/cult/rey/context-engine";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";

const STOP = new Set(
  "rey the and for what when how our you are was with that this about from".split(" "),
);

export function extractSearchTerms(question: string, extraSymbols: string[] = []): string[] {
  const terms = new Set<string>();
  for (const sym of extraSymbols) {
    if (sym.length >= 2) terms.add(sym.toUpperCase());
  }
  const tickers = question.match(/\$?[A-Z]{2,12}/g) ?? [];
  for (const t of tickers) terms.add(t.replace(/^\$/, "").toUpperCase());
  for (const word of question.toLowerCase().split(/\W+/)) {
    if (word.length >= 4 && !STOP.has(word)) terms.add(word);
  }
  if (/\byesterday\b/i.test(question)) terms.add("token");
  return [...terms].slice(0, 8);
}

export async function searchCultHistory(
  channelId: string,
  terms: string[],
  limit = 12,
): Promise<CultRow[]> {
  if (!hasServiceRoleEnv() || !terms.length) return [];
  const admin = createAdminClient();
  const { data } = await admin
    .from("cult_messages")
    .select("id, author_id, author_label, body, kind, reply_to, grok_bullets, created_at")
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .or(terms.map((t) => `body.ilike.%${t}%`).join(","))
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as CultRow[]).reverse();
}

export function formatHistorySearchBlock(rows: CultRow[]): string {
  if (!rows.length) return "";
  const lines = rows.map(
    (r) =>
      `- ${r.created_at.slice(0, 10)} ${r.author_label}: ${(r.kind === "grok" ? r.grok_bullets?.join(" ") : r.body)?.slice(0, 160)}`,
  );
  return "CULT HISTORY SEARCH (matching past discussion):\n" + lines.join("\n");
}

export async function searchReyMemoriesByTerms(
  channelId: string,
  terms: string[],
  viewerRole: string | null,
): Promise<string[]> {
  if (!hasServiceRoleEnv() || !terms.length) return [];
  const admin = createAdminClient();
  const isFounder = viewerRole === "founder";
  let q = admin
    .from("rey_memories")
    .select("summary, scope, channel_id")
    .or(terms.map((t) => `summary.ilike.%${t}%`).join(","))
    .order("created_at", { ascending: false })
    .limit(8);
  if (!isFounder) q = q.eq("visibility", "house");
  const { data } = await q;
  return (data ?? [])
    .filter((m) => m.scope === "house" || m.channel_id === channelId)
    .map((m) => m.summary);
}