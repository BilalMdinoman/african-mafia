import { getReyConfig } from "@/lib/cult/rey/config";
import {
  logParticipation,
  reyTriggerAlreadyHandled,
} from "@/lib/cult/rey/context-engine";
import { invokeRey } from "@/lib/cult/rey/invoke";
import {
  persistReyCultMessage,
  replyAnchorForCultMessage,
} from "@/lib/cult/rey/persist";

export async function runReyInvokePipeline(opts: {
  channelId: string;
  question: string;
  triggerType: string;
  triggerMessageId?: string;
  viewerId: string;
  participationDetail?: string;
}): Promise<{
  bullets: string[];
  live: boolean;
  reyMessageId: string | null;
  latencyMs: number;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCostUsd: number;
}> {
  const started = Date.now();
  const config = await getReyConfig();

  if (opts.triggerMessageId) {
    const dup = await reyTriggerAlreadyHandled(opts.triggerMessageId);
    if (dup) {
      return {
        bullets: [],
        live: false,
        reyMessageId: null,
        latencyMs: Date.now() - started,
        estimatedInputTokens: 0,
        estimatedOutputTokens: 0,
        estimatedCostUsd: 0,
      };
    }
  }

  const { bullets, live, usage } = await invokeRey({
    channelId: opts.channelId,
    question: opts.question,
    triggerType: opts.triggerType,
    triggerMessageId: opts.triggerMessageId,
    viewerId: opts.viewerId,
    logParticipation: false,
  });

  const replyTo =
    opts.triggerMessageId != null
      ? await replyAnchorForCultMessage(opts.triggerMessageId)
      : null;

  const reyMessageId = await persistReyCultMessage({
    channelId: opts.channelId,
    bullets,
    replyTo,
  });

  const latencyMs = Date.now() - started;
  await logParticipation({
    channelId: opts.channelId,
    triggerType: opts.triggerType,
    triggerMessageId: opts.triggerMessageId,
    reyMessageId: reyMessageId ?? undefined,
    latencyMs,
    ok: live,
    detail: opts.participationDetail ?? (live ? undefined : "fallback"),
    estimatedInputTokens: usage.inputTokens,
    estimatedOutputTokens: usage.outputTokens,
    estimatedCostUsd: usage.costUsd,
  });

  void config;
  return {
    bullets,
    live,
    reyMessageId,
    latencyMs,
    estimatedInputTokens: usage.inputTokens,
    estimatedOutputTokens: usage.outputTokens,
    estimatedCostUsd: usage.costUsd,
  };
}