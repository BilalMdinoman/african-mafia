import { requireClearedMemberApi } from "@/lib/intelligence/require-cleared-api";
import { fetchDexMarketByMint } from "@/lib/market/dexscreener";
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

  let pairHint = parsed.data.pair;
  if (!pairHint) {
    const market = await fetchDexMarketByMint(parsed.data.mint);
    pairHint = market?.pairAddress;
  }

  const { series, poolAddress, live } = await fetchLiveWireCharts(parsed.data.mint, pairHint);

  const emptyTfs = (Object.keys(series) as WireChartTf[]).filter((k) => series[k].length === 0);
  if (emptyTfs.length === 5) {
    return NextResponse.json(
      { error: "No chart data for this token yet", live: false },
      { status: 404 },
    );
  }

  return NextResponse.json({
    mint: parsed.data.mint,
    poolAddress,
    live,
    source: "geckoterminal",
    seriesByTf: series,
  });
}