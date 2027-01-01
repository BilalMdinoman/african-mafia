import type { DexMarketSnapshot } from "@/lib/market/dexscreener";
import { snapshotToDisplay, sparklineFromChanges } from "@/lib/market/dexscreener";
import { formatPercentPlain } from "@/lib/market/format";
import type { WireToken } from "@/lib/wire/types";

type ReportRow = {
  id: string;
  grade: WireToken["grade"];
  desk: WireToken["desk"];
  ai_brief: string;
  grade_note: string | null;
  security: {
    mintAuthorityDisabled?: boolean;
    freezeAuthorityDisabled?: boolean;
    lpLockedPercent?: number | null;
    top10HolderPercent?: number | null;
  } | null;
  market_snapshot: DexMarketSnapshot | null;
  token_assets: {
    id: string;
    mint: string;
    symbol: string | null;
    name: string | null;
    logo_url: string | null;
  } | null;
};

function unavailableWireToken(report: ReportRow): WireToken {
  const asset = report.token_assets!;
  const sym = asset.symbol ?? "???";
  const sec = report.security;
  return {
    id: report.id,
    symbol: sym,
    name: asset.name ?? sym,
    mint: asset.mint,
    mcap: "—",
    liquidity: "—",
    grade: report.grade,
    desk: report.desk,
    change: "—",
    priceUsd: "—",
    volume24h: "—",
    fdv: "—",
    holders: "—",
    top10Pct: sec?.top10HolderPercent != null ? formatPercentPlain(sec.top10HolderPercent) : "—",
    buyCount: 0,
    sellCount: 0,
    buyVolPct: 50,
    sparkline: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
    aiBrief: report.ai_brief,
    gradeNote: report.grade_note ?? "",
    logoUrl: asset.logo_url ?? undefined,
    poolDex: "—",
    change5m: "—",
    change1h: "—",
    change6h: "—",
    mintAuthDisabled: sec?.mintAuthorityDisabled ?? false,
    freezeAuthDisabled: sec?.freezeAuthorityDisabled ?? false,
    lpLockedPct:
      sec?.lpLockedPercent != null ? formatPercentPlain(sec.lpLockedPercent) : "—",
    marketAnchored: false,
    pairAddress: undefined,
  };
}

export function buildWireTokenFromReport(report: ReportRow): WireToken {
  const asset = report.token_assets;
  if (!asset) return unavailableWireToken(report);

  const snap = report.market_snapshot;
  if (!snap) return unavailableWireToken(report);

  const d = snapshotToDisplay(snap);
  const sym = asset.symbol ?? "???";
  const sec = report.security;

  return {
    id: report.id,
    symbol: sym,
    name: asset.name ?? sym,
    mint: asset.mint,
    mcap: d.mcap,
    liquidity: d.liquidity,
    grade: report.grade,
    desk: report.desk,
    change: d.change,
    priceUsd: d.priceUsd,
    volume24h: d.volume24h,
    fdv: d.fdv,
    holders: "—",
    top10Pct:
      sec?.top10HolderPercent != null ? formatPercentPlain(sec.top10HolderPercent) : "—",
    buyCount: snap.buyCount,
    sellCount: snap.sellCount,
    buyVolPct: snap.buyVolPct,
    sparkline: sparklineFromChanges(snap),
    aiBrief: report.ai_brief,
    gradeNote: report.grade_note ?? "",
    logoUrl: asset.logo_url ?? snap.logoUrl,
    poolDex: snap.poolDex,
    change5m: d.change5m,
    change1h: d.change1h,
    change6h: d.change6h,
    mintAuthDisabled: sec?.mintAuthorityDisabled ?? false,
    freezeAuthDisabled: sec?.freezeAuthorityDisabled ?? false,
    lpLockedPct:
      sec?.lpLockedPercent != null ? formatPercentPlain(sec.lpLockedPercent) : "—",
    marketAnchored: true,
    pairAddress: snap.pairAddress,
  };
}