import { requireClearedMemberApi } from "@/lib/intelligence/require-cleared-api";
import { getReyConfig } from "@/lib/cult/rey/config";
import {
  buildQuestionFromUserText,
  countRecentAutoResponses,
  loadChannelTranscript,
  autoParticipationAlreadyHandled,
  scoreAutoParticipation,
  shouldBlockReyLoop,
  isStaleTrigger,
} from "@/lib/cult/rey/context-engine";
import { runReyInvokePipeline } from "@/lib/cult/rey/run-invoke-pipeline";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  channelId: z.string().min(1).max(64),
  triggerMessageId: z.string().uuid(),
});

async function lastAutoAt(channelId: string): Promise<number> {
  if (!hasServiceRoleEnv()) return 0;
  const admin = createAdminClient();
  const { data } = await admin
    .from("rey_participation_log")
    .select("created_at")
    .eq("channel_id", channelId)
    .in("trigger_type", ["auto_normal", "auto_social"])
    .eq("ok", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.created_at ? Date.parse(data.created_at) : 0;
}

export async function POST(request: Request) {
  const gate = await requireClearedMemberApi();
  if (!gate.ok) return gate.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { channelId, triggerMessageId } = parsed.data;

  if (await autoParticipationAlreadyHandled(triggerMessageId)) {
    return NextResponse.json({ participated: false, reason: "already_handled" });
  }

  const config = await getReyConfig();
  if (!config.enabled || config.participation_mode === "quiet") {
    return NextResponse.json({ participated: false, reason: "quiet_mode" });
  }

  const rows = await loadChannelTranscript(channelId);
  const trigger = rows.find((r) => r.id === triggerMessageId);
  if (!trigger || trigger.kind === "grok") {
    return NextResponse.json({ participated: false, reason: "invalid_trigger" });
  }
  if (isStaleTrigger(trigger.created_at, 10 * 60 * 1000)) {
    return NextResponse.json({ participated: false, reason: "stale_trigger" });
  }

  if (shouldBlockReyLoop(rows)) {
    return NextResponse.json({ participated: false, reason: "rey_loop_guard" });
  }

  const mode = config.participation_mode as "normal" | "social";
  const { score, reason: scoreReason } = scoreAutoParticipation(rows, mode, {
    normal: config.auto_join_threshold_normal,
    social: config.auto_join_threshold_social,
  });
  if (score === 0) {
    return NextResponse.json({ participated: false, reason: scoreReason });
  }

  const hourly = await countRecentAutoResponses(channelId, 60 * 60 * 1000);
  if (hourly >= config.auto_max_per_channel_hour) {
    return NextResponse.json({ participated: false, reason: "hourly_cap" });
  }

  const last = await lastAutoAt(channelId);
  if (last && Date.now() - last < config.cooldown_seconds * 1000) {
    return NextResponse.json({ participated: false, reason: "cooldown" });
  }

  const question = buildQuestionFromUserText(trigger.body, trigger.reply_to);
  const triggerType = mode === "social" ? "auto_social" : "auto_normal";

  const result = await runReyInvokePipeline({
    channelId,
    question: `The House is discussing without paging you directly. When useful, join in naturally (do not repeat what others said). Topic thread:\n${question}`,
    triggerType,
    triggerMessageId,
    viewerId: gate.auth.userId,
    participationDetail: `score=${score}`,
  });

  if (!result.bullets.length && !result.reyMessageId) {
    return NextResponse.json({ participated: false, reason: "already_handled" });
  }

  return NextResponse.json({
    participated: true,
    bullets: result.bullets,
    messageId: result.reyMessageId,
  });
}