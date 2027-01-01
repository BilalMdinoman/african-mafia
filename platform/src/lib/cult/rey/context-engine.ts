import { normalizeAuthorLabel, profileCallName } from "@/lib/cult/member-call-name";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import type { ReyChatTurn } from "@/lib/cult/rey-context";

export type CultRow = {
  id: string;
  author_id: string | null;
  author_label: string;
  body: string;
  kind: string;
  reply_to: { id: string; author: string; preview: string } | null;
  grok_bullets: string[] | null;
  created_at: string;
};

export type ReyTrigger =
  | "mention"
  | "reply_to_rey"
  | "mention_in_thread"
  | "auto_normal"
  | "auto_social";

export { buildReyQuestion as buildQuestionFromUserText, hasReyMention, stripReyMention } from "@/lib/cult/rey/triggers";

export type AuthorCallInfo = {
  callName: string;
  role: string;
  standing: string | null;
};

export async function loadAuthorCallNames(rows: CultRow[]): Promise<Map<string, AuthorCallInfo>> {
  const out = new Map<string, AuthorCallInfo>();
  if (!hasServiceRoleEnv()) return out;
  const ids = [...new Set(rows.map((r) => r.author_id).filter((id): id is string => Boolean(id)))];
  if (!ids.length) return out;
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id, role, standing, username, display_name")
    .in("id", ids);
  for (const p of data ?? []) {
    out.set(p.id, {
      callName: profileCallName({ username: p.username, display_name: p.display_name }),
      role: p.role ?? "member",
      standing: p.standing ?? null,
    });
  }
  return out;
}

export function callNameForRow(row: CultRow, map: Map<string, AuthorCallInfo>): string {
  if (row.kind === "grok") return "REY";
  if (row.author_id && map.has(row.author_id)) return map.get(row.author_id)!.callName;
  return normalizeAuthorLabel(row.author_label);
}

export function buildMemberCallNamesBlock(
  rows: CultRow[],
  map: Map<string, AuthorCallInfo>,
  viewerId: string,
): string {
  const lines: string[] = [
    "MEMBER CALL NAMES (use exactly these in speech — never @prefix, never role titles like Founder or Admin):",
  ];
  for (const [id, info] of map) {
    if (id === viewerId) {
      lines.push(`- ${info.callName} (asking you now)`);
    } else {
      lines.push(`- ${info.callName}`);
    }
  }
  const labels = new Set(
    rows
      .filter((r) => r.kind !== "grok" && !r.author_id)
      .map((r) => normalizeAuthorLabel(r.author_label)),
  );
  for (const l of labels) lines.push(`- ${l}`);
  return lines.join("\n");
}

/** @deprecated use loadAuthorCallNames */
export async function loadAuthorRoles(
  rows: CultRow[],
): Promise<Map<string, { role: string; standing: string | null }>> {
  const full = await loadAuthorCallNames(rows);
  const out = new Map<string, { role: string; standing: string | null }>();
  for (const [id, v] of full) out.set(id, { role: v.role, standing: v.standing });
  return out;
}

export async function loadChannelTranscript(
  channelId: string,
  limit = 48,
): Promise<CultRow[]> {
  if (!hasServiceRoleEnv()) return [];
  const admin = createAdminClient();
  const { data } = await admin
    .from("cult_messages")
    .select("id, author_id, author_label, body, kind, reply_to, grok_bullets, created_at")
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).reverse() as CultRow[];
}

export function formatTranscriptForModel(
  rows: CultRow[],
  viewerId: string,
  callMap?: Map<string, AuthorCallInfo>,
): string {
  return rows
    .map((r) => {
      const name = callNameForRow(r, callMap ?? new Map());
      const replyAuthor = r.reply_to
        ? normalizeAuthorLabel(r.reply_to.author)
        : null;
      const reply = r.reply_to
        ? ` [reply→${r.reply_to.id.slice(0, 8)} ${replyAuthor}: "${r.reply_to.preview}"]`
        : "";
      const body =
        r.kind === "grok"
          ? (r.grok_bullets?.join(" ") ?? r.body)
          : r.body;
      return `(${r.id.slice(0, 8)}) ${name}${reply}: ${body}`;
    })
    .join("\n");
}

/** Short-term: parties, open questions, last REY line — not stored long-term. */
export function buildShortTermContextBlock(rows: CultRow[], triggerMessageId?: string): string {
  const human = rows.filter((r) => r.kind !== "grok");
  const recent = human.slice(-14);
  const parties = [...new Set(recent.map((r) => normalizeAuthorLabel(r.author_label)))];
  const openQs = recent
    .filter((r) => r.body.includes("?"))
    .slice(-4)
    .map((r) => `- ${normalizeAuthorLabel(r.author_label)}: ${r.body.slice(0, 140)}`);
  const lastRey = rows.filter((r) => r.kind === "grok").slice(-1)[0];
  const lines = [
    "SHORT-TERM CONTEXT (current room, not permanent memory):",
    `Active speakers recently: ${parties.join(", ") || "(none)"}`,
  ];
  if (openQs.length) lines.push("Open questions / prompts:", ...openQs);
  if (lastRey) {
    lines.push(
      `REY's last remark (${lastRey.id.slice(0, 8)}): ${(lastRey.grok_bullets?.join(" ") ?? lastRey.body).slice(0, 200)}`,
    );
  }
  if (triggerMessageId) {
    const root = computeThreadRootId(rows, triggerMessageId);
    if (root) lines.push(`Thread root id: ${root.slice(0, 8)}`);
    const focus = buildThreadFocus(rows, triggerMessageId);
    if (focus) lines.push("THREAD FOCUS for this invoke:", focus);
  }
  return lines.join("\n");
}

/** Stable thread id = root message id in reply chain. */
export function computeThreadRootId(rows: CultRow[], messageId: string): string | null {
  const byId = new Map(rows.map((r) => [r.id, r]));
  let walkId: string | undefined = messageId;
  const seen = new Set<string>();
  let root = messageId;
  while (walkId && !seen.has(walkId)) {
    seen.add(walkId);
    root = walkId;
    const row = byId.get(walkId);
    walkId = row?.reply_to?.id;
  }
  return root;
}

export function buildThreadFocus(rows: CultRow[], triggerMessageId: string): string {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const trigger = byId.get(triggerMessageId);
  if (!trigger) return "";

  const chain: CultRow[] = [];
  const seen = new Set<string>();
  let walkId: string | undefined = triggerMessageId;
  while (walkId && !seen.has(walkId)) {
    const row = byId.get(walkId);
    if (!row) break;
    seen.add(walkId);
    chain.unshift(row);
    walkId = row.reply_to?.id;
  }

  const threadParentId = trigger.reply_to?.id;
  const siblings = threadParentId
    ? rows.filter(
        (r) => r.reply_to?.id === threadParentId && r.id !== triggerMessageId && r.kind !== "grok",
      )
    : [];

  const narr = chain
    .filter((r) => r.kind !== "grok")
    .map((r) => `${normalizeAuthorLabel(r.author_label)}: ${r.body.slice(0, 120)}`)
    .join(" → ");

  const parts = [
    `Trigger speaker: ${normalizeAuthorLabel(trigger.author_label)}`,
    `Chain: ${narr || trigger.body.slice(0, 120)}`,
  ];
  if (siblings.length) {
    parts.push(
      `Others in same thread: ${siblings.map((s) => `${normalizeAuthorLabel(s.author_label)}: ${s.body.slice(0, 80)}`).join("; ")}`,
    );
  }
  return parts.join("\n");
}

export function isStaleTrigger(createdAtIso: string, maxAgeMs = 12 * 60 * 1000): boolean {
  const t = Date.parse(createdAtIso);
  if (!Number.isFinite(t)) return true;
  return Date.now() - t > maxAgeMs;
}

export function transcriptToChatTurns(
  rows: CultRow[],
  _viewerId: string,
  max = 20,
  callMap?: Map<string, AuthorCallInfo>,
): ReyChatTurn[] {
  const map = callMap ?? new Map();
  const slice = rows.slice(-max);
  return slice.map((r) => {
    if (r.kind === "grok") {
      return { role: "assistant" as const, content: r.grok_bullets?.join("\n\n") ?? r.body };
    }
    const prefix = `${callNameForRow(r, map)}: `;
    const reply = r.reply_to
      ? `[re:${normalizeAuthorLabel(r.reply_to.author)}] `
      : "";
    return { role: "user" as const, content: `${prefix}${reply}${r.body}` };
  });
}

export function shouldBlockReyLoop(rows: CultRow[]): boolean {
  const tail = rows.slice(-3);
  if (tail.length === 0) return true;
  if (tail[tail.length - 1]?.kind === "grok") return true;
  if (tail.length >= 2 && tail[tail.length - 1]?.kind === "grok" && tail[tail.length - 2]?.kind === "grok")
    return true;
  return false;
}

export function scoreAutoParticipation(
  rows: CultRow[],
  mode: "normal" | "social",
  thresholds?: { normal: number; social: number },
): { score: number; reason: string; threshold: number } {
  const human = rows.filter((r) => r.kind !== "grok").slice(-10);
  if (human.length < 2) return { score: 0, reason: "too_quiet", threshold: 99 };

  const text = human.map((r) => r.body.toLowerCase()).join(" ");
  const last = human[human.length - 1]?.body ?? "";
  let score = 0;
  const reasons: string[] = [];

  if (/\?/.test(last)) {
    score += 2;
    reasons.push("question");
  }
  if (/(token|sol|mint|liquidity|volume|trade|bagman|wire|pump|rug|chart|entry|stop)/i.test(text)) {
    score += 2;
    reasons.push("trading_topic");
  }
  if (/(meeting|livekit|desk call|room|speaking)/i.test(text)) {
    score += 2;
    reasons.push("meeting_topic");
  }
  if (/(clearance|membership|opay|founder|house rule)/i.test(text)) {
    score += 1;
    reasons.push("house_ops");
  }
  if (human.length >= 3) {
    score += 1;
    reasons.push("multi_party");
  }
  const authors = new Set(human.map((r) => r.author_label));
  if (authors.size >= 2) {
    score += 1;
    reasons.push("two_voices");
  }
  const disagreement = /(disagree|wrong|doubt|bearish|bullish|i think|risk|nah|cap)/i.test(text);
  if (disagreement) {
    score += 2;
    reasons.push("debate");
  }
  if (mode === "social" && last.length > 120) {
    score += 1;
    reasons.push("substantive");
  }

  const threshold =
    mode === "social"
      ? (thresholds?.social ?? 3)
      : (thresholds?.normal ?? 5);

  return {
    score: score >= threshold ? score : 0,
    reason: score >= threshold ? reasons.join(",") : `below_threshold(${score}<${threshold})`,
    threshold,
  };
}

export async function countRecentAutoResponses(channelId: string, withinMs: number): Promise<number> {
  if (!hasServiceRoleEnv()) return 99;
  const admin = createAdminClient();
  const since = new Date(Date.now() - withinMs).toISOString();
  const { count } = await admin
    .from("rey_participation_log")
    .select("id", { count: "exact", head: true })
    .eq("channel_id", channelId)
    .in("trigger_type", ["auto_normal", "auto_social"])
    .eq("ok", true)
    .gte("created_at", since);
  return count ?? 0;
}

export async function autoParticipationAlreadyHandled(triggerMessageId: string): Promise<boolean> {
  return reyTriggerAlreadyHandled(triggerMessageId, ["auto_normal", "auto_social"]);
}

/** Prevent duplicate REY responses for the same member message. */
export async function reyTriggerAlreadyHandled(
  triggerMessageId: string,
  triggerTypes?: string[],
): Promise<boolean> {
  if (!hasServiceRoleEnv()) return false;
  const admin = createAdminClient();
  let q = admin
    .from("rey_participation_log")
    .select("id", { count: "exact", head: true })
    .eq("trigger_message_id", triggerMessageId);
  if (triggerTypes?.length) {
    q = q.in("trigger_type", triggerTypes);
  }
  const { count } = await q;
  return (count ?? 0) > 0;
}

export async function logParticipation(opts: {
  channelId: string;
  triggerType: string;
  triggerMessageId?: string;
  reyMessageId?: string;
  latencyMs?: number;
  ok: boolean;
  detail?: string;
  estimatedInputTokens?: number;
  estimatedOutputTokens?: number;
  estimatedCostUsd?: number;
}) {
  if (!hasServiceRoleEnv()) return;
  const admin = createAdminClient();
  await admin.from("rey_participation_log").insert({
    channel_id: opts.channelId,
    trigger_type: opts.triggerType,
    trigger_message_id: opts.triggerMessageId ?? null,
    rey_message_id: opts.reyMessageId ?? null,
    latency_ms: opts.latencyMs ?? null,
    ok: opts.ok,
    detail: opts.detail ?? null,
    estimated_input_tokens: opts.estimatedInputTokens ?? null,
    estimated_output_tokens: opts.estimatedOutputTokens ?? null,
    estimated_cost_usd: opts.estimatedCostUsd ?? null,
  });
}