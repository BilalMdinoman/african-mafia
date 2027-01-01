import { getReyConfig } from "@/lib/cult/rey/config";
import { loadChannelTranscript } from "@/lib/cult/rey/context-engine";
import { callReyModel } from "@/lib/cult/rey-model";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";

const EXTRACT_SYSTEM = `You extract durable facts for REY (House Companion) long-term memory.
Reply with ONE JSON object only, no markdown:
{"remember":true|false,"summary":"one sentence under 200 chars","tags":["short","tags"]}
Remember only: decisions, preferences, recurring topics, names+roles, trading theses, house rules members stated.
Skip: greetings, jokes only, secrets/passwords, one-off filler, @rey commands.`;

function parseExtractJson(text: string): { remember: boolean; summary: string; tags: string[] } | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const raw = JSON.parse(text.slice(start, end + 1)) as {
      remember?: boolean;
      summary?: string;
      tags?: string[];
    };
    if (!raw.remember || !raw.summary?.trim()) return null;
    const summary = raw.summary.trim().slice(0, 800);
    if (summary.length < 12) return null;
    return {
      remember: true,
      summary,
      tags: (raw.tags ?? []).map((t) => String(t).slice(0, 32)).slice(0, 6),
    };
  } catch {
    return null;
  }
}

async function alreadyCapturedMessage(messageId: string): Promise<boolean> {
  if (!hasServiceRoleEnv()) return true;
  const admin = createAdminClient();
  const { count } = await admin
    .from("rey_memories")
    .select("id", { count: "exact", head: true })
    .contains("source_message_ids", [messageId]);
  return (count ?? 0) > 0;
}

async function recentAutoCount(channelId: string, withinMs: number): Promise<number> {
  if (!hasServiceRoleEnv()) return 99;
  const admin = createAdminClient();
  const since = new Date(Date.now() - withinMs).toISOString();
  const { count } = await admin
    .from("rey_memories")
    .select("id", { count: "exact", head: true })
    .eq("origin", "auto")
    .eq("scope", "channel")
    .eq("channel_id", channelId)
    .gte("created_at", since);
  return count ?? 0;
}

export async function maybeExtractReyMemory(opts: {
  channelId: string;
  messageId: string;
  authorLabel: string;
  body: string;
}): Promise<{ stored: boolean; reason: string }> {
  const config = await getReyConfig();
  if (!config.auto_memory_enabled) return { stored: false, reason: "disabled" };

  const body = opts.body.trim();
  if (body.length < 48) return { stored: false, reason: "too_short" };
  if (/@rey\b/i.test(body) && body.length < 120) return { stored: false, reason: "rey_invoke_only" };

  if (await alreadyCapturedMessage(opts.messageId)) {
    return { stored: false, reason: "already_captured" };
  }
  if ((await recentAutoCount(opts.channelId, 60 * 60 * 1000)) >= 8) {
    return { stored: false, reason: "hourly_cap" };
  }

  const rows = await loadChannelTranscript(opts.channelId, 12);
  const context = rows
    .slice(-6)
    .map((r) => `${r.author_label}: ${r.body.slice(0, 160)}`)
    .join("\n");

  const bullets = await callReyModel(
    `Channel #${opts.channelId}\nFrom ${opts.authorLabel}:\n${body}\n\nRecent thread:\n${context}`,
    [],
    EXTRACT_SYSTEM,
    { temperature: 0.15, maxTokens: 320 },
  );
  if (!bullets?.length) return { stored: false, reason: "no_model" };

  const parsed = parseExtractJson(bullets.join("\n"));
  if (!parsed) return { stored: false, reason: "no_fact" };

  if (!hasServiceRoleEnv()) return { stored: false, reason: "no_service_role" };
  const admin = createAdminClient();
  const { error } = await admin.from("rey_memories").insert({
    scope: "channel",
    channel_id: opts.channelId,
    summary: parsed.summary,
    tags: parsed.tags,
    source_message_ids: [opts.messageId],
    visibility: config.auto_memory_visibility,
    origin: "auto",
    created_by: null,
  });

  if (error) return { stored: false, reason: "db_error" };
  return { stored: true, reason: "ok" };
}