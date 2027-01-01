import type { CultRow } from "@/lib/cult/rey/context-engine";
import { callReyModel } from "@/lib/cult/rey-model";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";

const SUMMARY_PROMPT = `Summarise this Cult channel excerpt for REY context: key debates, token names, decisions, open questions. Under 220 words. Factual only.`;

export async function loadChannelSummaryBlock(channelId: string): Promise<string> {
  if (!hasServiceRoleEnv()) return "";
  const admin = createAdminClient();
  const { data } = await admin
    .from("rey_channel_summaries")
    .select("summary, updated_at")
    .eq("channel_id", channelId)
    .maybeSingle();
  if (!data?.summary) return "";
  return `EARLIER CHANNEL SUMMARY (through ${data.updated_at.slice(0, 10)}):\n${data.summary}`;
}

export async function maybeRefreshChannelSummary(channelId: string): Promise<void> {
  if (!hasServiceRoleEnv()) return;
  const admin = createAdminClient();
  const { count } = await admin
    .from("cult_messages")
    .select("id", { count: "exact", head: true })
    .eq("channel_id", channelId)
    .is("deleted_at", null);
  if ((count ?? 0) < 36) return;

  const { data: existing } = await admin
    .from("rey_channel_summaries")
    .select("updated_at, message_count")
    .eq("channel_id", channelId)
    .maybeSingle();

  if (existing?.updated_at && Date.now() - Date.parse(existing.updated_at) < 15 * 60 * 1000) {
    return;
  }
  if (existing && (count ?? 0) - (existing.message_count ?? 0) < 12) return;

  const { data: older } = await admin
    .from("cult_messages")
    .select("author_label, body, kind, grok_bullets, created_at")
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(80);

  const rows = (older ?? []) as CultRow[];
  const slice = rows.slice(0, Math.max(0, rows.length - 28));
  if (slice.length < 10) return;

  const excerpt = slice
    .map(
      (r) =>
        `${r.created_at.slice(0, 10)} ${r.author_label}: ${r.kind === "grok" ? r.grok_bullets?.join(" ") : r.body}`.slice(
          0,
          200,
        ),
    )
    .join("\n");

  const bullets = await callReyModel(excerpt, [], SUMMARY_PROMPT, {
    temperature: 0.2,
    maxTokens: 320,
  });
  const summary = bullets?.join("\n").trim();
  if (!summary) return;

  const through = slice[slice.length - 1]?.created_at ?? new Date().toISOString();
  await admin.from("rey_channel_summaries").upsert({
    channel_id: channelId,
    summary,
    through_created_at: through,
    message_count: count ?? 0,
    updated_at: new Date().toISOString(),
  });
}