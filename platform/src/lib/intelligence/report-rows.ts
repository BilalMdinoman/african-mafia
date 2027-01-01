import type { DexMarketSnapshot } from "@/lib/market/dexscreener";

export type TokenAssetRow = {
  id: string;
  mint: string;
  symbol: string | null;
  name: string | null;
  logo_url: string | null;
};

export type ResearchReportRow = {
  id: string;
  provider: string;
  provider_version: string | null;
  external_id: string | null;
  grade: string;
  desk: string;
  ai_brief: string;
  grade_note: string | null;
  supporting_points: string[] | null;
  risk_points: string[] | null;
  security: Record<string, unknown> | null;
  confidence: number | null;
  researched_at: string;
  source_urls: string[] | null;
  market_snapshot: DexMarketSnapshot | null;
  token_assets: TokenAssetRow | TokenAssetRow[] | null;
};

export const REPORT_LIST_SELECT = `
  id,
  provider,
  provider_version,
  external_id,
  grade,
  desk,
  ai_brief,
  grade_note,
  supporting_points,
  risk_points,
  security,
  confidence,
  researched_at,
  source_urls,
  market_snapshot,
  token_assets (
    id,
    mint,
    symbol,
    name,
    logo_url
  )
`;

export function singleAsset(
  raw: ResearchReportRow["token_assets"],
): TokenAssetRow | null {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw;
}