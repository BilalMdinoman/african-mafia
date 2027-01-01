import { listWireTokensForDesk } from "@/lib/intelligence/list-wire-tokens";

export function extractTickerCandidates(text: string): string[] {
  const fromQ = text.match(/\$?[A-Z]{2,10}/g) ?? [];
  return [...new Set(fromQ.map((t) => t.replace(/^\$/, "").toUpperCase()))].slice(0, 5);
}

export async function buildTradingDeepBlock(question: string, transcriptSnippet: string): Promise<string> {
  const merged = `${question}\n${transcriptSnippet}`;
  if (!/(token|sol|mint|liquidity|volume|trade|wire|bagman|pump|rug|chart|holder)/i.test(merged)) {
    return "";
  }

  const tickers = extractTickerCandidates(merged);
  if (!tickers.length) return "";

  const tokens = await listWireTokensForDesk(50);
  const hits = tokens.filter((t) => tickers.includes(t.symbol.toUpperCase()));
  if (!hits.length) {
    return `TRADING LOOKUP: asked about ${tickers.join(", ")} — no active Night Wire report for those symbols right now. Say so; do not invent data.`;
  }

  const lines = hits.map((t) => {
    return [
      `${t.symbol} (as of desk load)`,
      `desk=${t.desk} grade=${t.grade} gradeNote=${t.gradeNote?.slice(0, 120)}`,
      `price=${t.priceUsd} liq=${t.liquidity} vol24=${t.volume24h} ch24=${t.change}`,
      `mintAuth=${t.mintAuthDisabled} freeze=${t.freezeAuthDisabled} lp=${t.lpLockedPct} holders=${t.holders} top10=${t.top10Pct}`,
      `thesis: ${t.aiBrief.slice(0, 200)}`,
    ].join(" | ");
  });

  return "TRADING DEEP DIVE (verified wire + snapshot only):\n" + lines.join("\n");
}