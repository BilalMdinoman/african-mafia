import { fetchDexMarketByMint } from "@/lib/market/dexscreener";

export type DexPairRef = {
  mint: string;
  pairAddress: string;
  dexId: string;
  dexLabel: string;
};

/** Resolve the same pool DexScreener shows for a Solana token (highest liquidity). */
export async function resolveDexScreenerPair(
  mint: string,
  pairHint?: string | null,
): Promise<DexPairRef | null> {
  const market = await fetchDexMarketByMint(mint);
  if (!market?.pairAddress && !pairHint) return null;

  const pairAddress = pairHint ?? market!.pairAddress!;
  let dexId = "unknown";
  const raw = market?.raw as { dexId?: string } | undefined;
  if (raw?.dexId) dexId = raw.dexId;

  if (!raw?.dexId && pairAddress) {
    const res = await fetch(`https://api.dexscreener.com/latest/dex/pairs/solana/${pairAddress}`, {
      next: { revalidate: 120 },
    });
    if (res.ok) {
      const json = (await res.json()) as { pair?: { dexId?: string } };
      if (json.pair?.dexId) dexId = json.pair.dexId;
    }
  }

  const dexLabel = dexId.charAt(0).toUpperCase() + dexId.slice(1);
  return { mint, pairAddress, dexId, dexLabel };
}