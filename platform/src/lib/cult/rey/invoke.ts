import { loadChannelSummaryBlock, maybeRefreshChannelSummary } from "@/lib/cult/rey/channel-summary";
import { estimateReyCostUsd, estimateTokenCount } from "@/lib/cult/rey/cost-estimate";
import { getReyConfig } from "@/lib/cult/rey/config";
import {
  buildMemberCallNamesBlock,
  buildShortTermContextBlock,
  formatTranscriptForModel,
  loadAuthorCallNames,
  loadChannelTranscript,
  logParticipation,
  transcriptToChatTurns,
} from "@/lib/cult/rey/context-engine";
import {
  extractSearchTerms,
  formatHistorySearchBlock,
  searchCultHistory,
  searchReyMemoriesByTerms,
} from "@/lib/cult/rey/history-search";
import { profileCallName } from "@/lib/cult/member-call-name";
import { buildReyKnowledgeBundle, loadReyMemories } from "@/lib/cult/rey/knowledge";
import { buildReySystemPrompt } from "@/lib/cult/rey/personality";
import { buildTradingDeepBlock } from "@/lib/cult/rey/trading-deep";
import { callReyModel, resolveReyProvider } from "@/lib/cult/rey-model";
import { reyFallbackBullets } from "@/lib/cult/rey-context";
import { listWireTokensForDesk } from "@/lib/intelligence/list-wire-tokens";
import { createClient } from "@/lib/supabase/server";

export type ReyInvokeUsage = {
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
};

export async function invokeRey(opts: {
  channelId: string;
  question: string;
  triggerType: string;
  triggerMessageId?: string;
  viewerId: string;
  logParticipation?: boolean;
}): Promise<{ bullets: string[]; live: boolean; usage: ReyInvokeUsage }> {
  const started = Date.now();
  const config = await getReyConfig();
  const provider = resolveReyProvider(config);
  if (!config.enabled) {
    return {
      bullets: ["REY is resting — the Founder has paused the House Companion."],
      live: false,
      usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
    };
  }

  void maybeRefreshChannelSummary(opts.channelId).catch(() => {});

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, username, display_name")
    .eq("id", opts.viewerId)
    .maybeSingle();

  const rows = await loadChannelTranscript(opts.channelId);
  const callMap = await loadAuthorCallNames(rows);
  if (profile && !callMap.has(opts.viewerId)) {
    callMap.set(opts.viewerId, {
      callName: profileCallName({
        username: profile.username,
        display_name: profile.display_name,
      }),
      role: profile.role ?? "member",
      standing: null,
    });
  }
  const memberNames = buildMemberCallNamesBlock(rows, callMap, opts.viewerId);
  const transcript = formatTranscriptForModel(rows, opts.viewerId, callMap);
  const shortTerm = buildShortTermContextBlock(rows, opts.triggerMessageId);
  const channelSummary = await loadChannelSummaryBlock(opts.channelId);

  const wireSymbols = (await listWireTokensForDesk(30)).map((t) => t.symbol);
  const terms = extractSearchTerms(opts.question, wireSymbols);
  const historyHits = await searchCultHistory(opts.channelId, terms);
  const historyBlock = formatHistorySearchBlock(historyHits);
  const memoryExtras = await searchReyMemoriesByTerms(
    opts.channelId,
    terms,
    profile?.role ?? null,
  );

  let memory = await loadReyMemories(opts.channelId, profile?.role ?? null);
  if (memoryExtras.length) {
    memory = `${memory}\n\nMEMORY SEARCH (query terms):\n${memoryExtras.map((s) => `- ${s}`).join("\n")}`;
  }

  const knowledge = await buildReyKnowledgeBundle(
    opts.viewerId,
    profile?.role ?? null,
    config,
  );
  const tradingDeep = await buildTradingDeepBlock(opts.question, transcript.slice(-2500));
  const history = transcriptToChatTurns(rows, opts.viewerId, 22, callMap);

  const system = buildReySystemPrompt({
    founderNotes: config.personality_notes ?? undefined,
    knowledge: [memberNames, knowledge, channelSummary, historyBlock, tradingDeep]
      .filter(Boolean)
      .join("\n\n"),
    memory,
    shortTerm,
    transcript,
  });

  const inputEstimate = estimateTokenCount(system + opts.question + history.map((h) => h.content).join(""));

  const modelBullets = await callReyModel(opts.question, history, system, {
    provider: config.model_provider,
    modelId: config.model_id,
    temperature: config.model_temperature,
  });
  const live = modelBullets != null;
  const bullets = modelBullets ?? (await reyFallbackBullets(opts.question));
  const outputEstimate = estimateTokenCount(bullets.join("\n"));
  const usage: ReyInvokeUsage = {
    inputTokens: inputEstimate,
    outputTokens: outputEstimate,
    costUsd: estimateReyCostUsd(provider, inputEstimate, outputEstimate),
  };

  if (opts.logParticipation !== false) {
    await logParticipation({
      channelId: opts.channelId,
      triggerType: opts.triggerType,
      triggerMessageId: opts.triggerMessageId,
      latencyMs: Date.now() - started,
      ok: live,
      detail: live ? undefined : "fallback",
      estimatedInputTokens: usage.inputTokens,
      estimatedOutputTokens: usage.outputTokens,
      estimatedCostUsd: usage.costUsd,
    });
  }

  return { bullets, live, usage };
}