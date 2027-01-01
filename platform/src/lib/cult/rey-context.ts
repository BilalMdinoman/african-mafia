import {
  REY_HOUSE_RULES,
  REY_IDENTITY,
  REY_RESPONSE_STYLE,
} from "@/lib/cult/rey/personality";
import { listWireTokensForDesk } from "@/lib/intelligence/list-wire-tokens";

export type ReyChatTurn = { role: "user" | "assistant"; content: string };

/** Legacy / default system context when no full Cult bundle is passed. */
export async function buildReyPlatformContext(): Promise<string> {
  const tokens = await listWireTokensForDesk(30);
  const lines = tokens.map(
    (t) =>
      `- ${t.symbol} mint=${t.mint.slice(0, 8)}… grade=${t.grade} desk=${t.desk} price=${t.priceUsd} liq=${t.liquidity} ch24=${t.change} brief=${t.aiBrief.slice(0, 160)}`,
  );

  return [
    REY_IDENTITY,
    REY_HOUSE_RULES,
    REY_RESPONSE_STYLE,
    "Current Night Wire active tokens:",
    lines.length ? lines.join("\n") : "(no active reports yet)",
  ].join("\n\n");
}

export async function reyFallbackBullets(question: string): Promise<string[]> {
  const tokens = await listWireTokensForDesk(12);
  const digest =
    tokens.length === 0
      ? "Night Wire awaits today's Grok ingest — nothing on the wire yet."
      : tokens
          .slice(0, 6)
          .map((t) => `${t.symbol} · ${t.desk} · grade ${t.grade} · ${t.change}`)
          .join("; ");

  const q = question.slice(0, 180) + (question.length > 180 ? "…" : "");

  return [
    `You asked: ${q}`,
    `Now then — the model path is quiet, but the wire is still readable: ${digest}`,
    "For full conversation in character, ensure GROQ_API_KEY or XAI_API_KEY is set server-side. I shall speak properly once that's live.",
    "Gentlemen, mind the risk: size small until the House regime and your own ledger agree.",
  ];
}