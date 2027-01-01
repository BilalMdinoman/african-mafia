import { requireClearedMemberApi } from "@/lib/intelligence/require-cleared-api";
import { resolveDexScreenerPair } from "@/lib/market/dexscreener-pair";
import { fetchGeckoPoolTrades } from "@/lib/market/gecko-trades";
import { patchSeriesWithLivePrice } from "@/lib/market/patch-live-bar";
import { fetchLiveWireCharts, type WireChartTf } from "@/lib/market/geckoterminal-ohlc";
import { NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  mint: z.string().min(20).max(64),
  pair: z.string().optional(),
});

export async function GET(request: Request) {
  const gate = await requireClearedMemberApi();
  if (!gate.ok) return gate.response;

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    mint: url.searchParams.get("mint"),
    pair: url.searchParams.get("pair") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid mint" }, { status: 400 });
  }

  const dexPair = await resolveDexScreenerPair(parsed.data.mint, parsed.data.pair);
  const poolAddress = dexPair?.pairAddress ?? parsed.data.pair ?? null;
  if (!poolAddress) {
    return NextResponse.json({ error: "No DexScreener pool for this mint" }, { status: 404 });
  }

  const [{ series: rawSeries, live }, trades] = await Promise.all([
    fetchLiveWireCharts(parsed.data.mint, poolAddress),
    fetchGeckoPoolTrades(poolAddress, 20),
  ]);

  const { series, livePrice } = await patchSeriesWithLivePrice(parsed.data.mint, rawSeries);

  const barCount = (Object.keys(series) as WireChartTf[]).reduce(
    (n, k) => n + (series[k]?.length ?? 0),
    0,
  );
  if (barCount === 0) {
    return NextResponse.json({ error: "Chart bars unavailable for pool" }, { status: 404 });
  }

  return NextResponse.json({
    mint: parsed.data.mint,
    poolAddress,
    dexScreenerUrl: `https://dexscreener.com/solana/${poolAddress}`,
    dex: dexPair?.dexLabel ?? "DEX",
    live,
    seriesByTf: series,
    trades,
    sources: {
      pool: "dexscreener",
      ohlc: "geckoterminal",
      trades: "geckoterminal",
    },
    livePriceUsd: livePrice,
    updatedAt: new Date().toISOString(),
  });
}