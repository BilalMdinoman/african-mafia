import type { DexMarketSnapshot } from "@/lib/market/dexscreener";
import { snapshotToDisplay } from "@/lib/market/dexscreener";
import type { ResearchReportRow } from "./report-rows";
import { singleAsset } from "./report-rows";

export type ReportMarketJson = {
  priceUsd: number | null;
  marketCap: number | null;
  fdv: number | null;
  liquidityUsd: number | null;
  volume24h: number | null;
  change24h: number | null;
  poolDex: string | null;
  fetchedAt: string | null;
  display: ReturnType<typeof snapshotToDisplay> | null;
};

export type ReportJson = {
  reportId: string;
  provider: string;
  providerVersion: string | null;
  externalId: string | null;
  network: "solana";
  mint: string;
  symbol: string;
  name: string;
  grade: string;
  desk: string;
  aiBrief: string;
  gradeNote: string | null;
  supportingPoints: string[];
  riskPoints: string[];
  security: Record<string, unknown> | null;
  confidence: number | null;
  researchedAt: string;
  sourceUrls: string[];
  market: ReportMarketJson;
};

function marketJson(snap: DexMarketSnapshot | null): ReportMarketJson {
  if (!snap) {
    return {
      priceUsd: null,
      marketCap: null,
      fdv: null,
      liquidityUsd: null,
      volume24h: null,
      change24h: null,
      poolDex: null,
      fetchedAt: null,
      display: null,
    };
  }
  const display = snapshotToDisplay(snap);
  return {
    priceUsd: snap.priceUsd,
    marketCap: snap.mcap,
    fdv: snap.fdv,
    liquidityUsd: snap.liquidityUsd,
    volume24h: snap.volume24h,
    change24h: snap.change24h,
    poolDex: snap.poolDex,
    fetchedAt: snap.fetchedAt,
    display,
  };
}

export function reportRowToJson(
  row: ResearchReportRow,
  liveMarket: DexMarketSnapshot | null,
): ReportJson {
  const asset = singleAsset(row.token_assets);
  const sym = asset?.symbol ?? "???";
  const snap = liveMarket ?? row.market_snapshot;

  return {
    reportId: row.id,
    provider: row.provider,
    providerVersion: row.provider_version,
    externalId: row.external_id,
    network: "solana",
    mint: asset?.mint ?? "",
    symbol: sym,
    name: asset?.name ?? sym,
    grade: row.grade,
    desk: row.desk,
    aiBrief: row.ai_brief,
    gradeNote: row.grade_note,
    supportingPoints: row.supporting_points ?? [],
    riskPoints: row.risk_points ?? [],
    security: row.security,
    confidence: row.confidence,
    researchedAt: row.researched_at,
    sourceUrls: row.source_urls ?? [],
    market: marketJson(snap),
  };
}