import type { OhlcBar } from "@/lib/wire/types";
import type { WireChartTf } from "@/lib/market/geckoterminal-ohlc";
import { fetchDexMarketByMint } from "@/lib/market/dexscreener";

export async function patchSeriesWithLivePrice(
  mint: string,
  series: Record<WireChartTf, OhlcBar[]>,
): Promise<{ series: Record<WireChartTf, OhlcBar[]>; livePrice: number | null }> {
  const market = await fetchDexMarketByMint(mint);
  const livePrice = market?.priceUsd ?? null;
  if (livePrice == null || !Number.isFinite(livePrice)) {
    return { series, livePrice: null };
  }

  const out = { ...series };
  for (const tf of Object.keys(out) as WireChartTf[]) {
    const bars = out[tf];
    if (!bars?.length) continue;
    const last = bars[bars.length - 1]!;
    const c = livePrice;
    const h = Math.max(last.h, c);
    const l = Math.min(last.l, c);
    out[tf] = [...bars.slice(0, -1), { ...last, c, h, l }];
  }
  return { series: out, livePrice };
}