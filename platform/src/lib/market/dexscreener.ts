import { formatPct, formatUsdCompact } from "@/lib/market/format";

export type DexMarketSnapshot = {
  priceUsd: number | null;
  mcap: number | null;
  fdv: number | null;
  liquidityUsd: number | null;
  volume24h: number | null;
  change5m: number | null;
  change1h: number | null;
  change6h: number | null;
  change24h: number | null;
  buyCount: number;
  sellCount: number;
  buyVolPct: number;
  poolDex: string;
  logoUrl?: string;
  pairAddress?: string;
  fetchedAt: string;
  raw?: unknown;
};

type DexPair = {
  chainId?: string;
  dexId?: string;
  pairAddress?: string;
  priceUsd?: string;
  fdv?: number;
  marketCap?: number;
  volume?: { h24?: number };
  priceChange?: { m5?: number; h1?: number; h6?: number; h24?: number };
  liquidity?: { usd?: number };
  txns?: { h24?: { buys?: number; sells?: number } };
  baseToken?: { address?: string };
  info?: { imageUrl?: string };
};

type DexResponse = { pairs?: DexPair[] | null };

function pickBestSolanaPair(pairs: DexPair[]): DexPair | null {
  const sol = pairs.filter((p) => p.chainId === "solana" || !p.chainId);
  if (sol.length === 0) return pairs[0] ?? null;
  return [...sol].sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0] ?? null;
}

export async function fetchDexMarketByMint(mint: string): Promise<DexMarketSnapshot | null> {
  const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${mint}`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as DexResponse;
  const pairs = data.pairs ?? [];
  if (!pairs.length) return null;
  const pair = pickBestSolanaPair(pairs);
  if (!pair) return null;

  const priceUsd = pair.priceUsd ? parseFloat(pair.priceUsd) : null;
  const buys = pair.txns?.h24?.buys ?? 0;
  const sells = pair.txns?.h24?.sells ?? 0;
  const totalTxn = buys + sells;
  const buyVolPct = totalTxn > 0 ? Math.round((buys / totalTxn) * 100) : 50;

  return {
    priceUsd,
    mcap: pair.marketCap ?? null,
    fdv: pair.fdv ?? null,
    liquidityUsd: pair.liquidity?.usd ?? null,
    volume24h: pair.volume?.h24 ?? null,
    change5m: pair.priceChange?.m5 ?? null,
    change1h: pair.priceChange?.h1 ?? null,
    change6h: pair.priceChange?.h6 ?? null,
    change24h: pair.priceChange?.h24 ?? null,
    buyCount: buys,
    sellCount: sells,
    buyVolPct,
    poolDex: pair.dexId ? pair.dexId.charAt(0).toUpperCase() + pair.dexId.slice(1) : "DEX",
    logoUrl: pair.info?.imageUrl,
    pairAddress: pair.pairAddress,
    fetchedAt: new Date().toISOString(),
    raw: pair,
  };
}

export function snapshotToDisplay(s: DexMarketSnapshot) {
  return {
    priceUsd: formatUsdCompact(s.priceUsd),
    mcap: formatUsdCompact(s.mcap),
    fdv: formatUsdCompact(s.fdv),
    liquidity: formatUsdCompact(s.liquidityUsd),
    volume24h: formatUsdCompact(s.volume24h),
    change: formatPct(s.change24h),
    change5m: formatPct(s.change5m),
    change1h: formatPct(s.change1h),
    change6h: formatPct(s.change6h),
  };
}

export function sparklineFromChanges(s: DexMarketSnapshot): number[] {
  const pts = [s.change5m, s.change1h, s.change6h, s.change24h].map((v) => v ?? 0);
  const base = 0.5;
  let acc = base;
  const out: number[] = [];
  for (const p of pts) {
    acc = Math.max(0.1, Math.min(1, acc + p / 200));
    out.push(acc);
  }
  while (out.length < 10) {
    const last = out[out.length - 1] ?? base;
    out.push(last);
  }
  return out;
}