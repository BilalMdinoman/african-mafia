import { fetchDexMarketByMint } from "@/lib/market/dexscreener";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportRowToJson, type ReportJson } from "./report-json";
import {
  REPORT_LIST_SELECT,
  type ResearchReportRow,
  singleAsset,
} from "./report-rows";

async function liveMarketForMint(mint: string) {
  try {
    return await fetchDexMarketByMint(mint);
  } catch {
    return null;
  }
}

async function hydrateMarkets(
  rows: ResearchReportRow[],
): Promise<Map<string, Awaited<ReturnType<typeof fetchDexMarketByMint>>>> {
  const mints = [...new Set(rows.map((r) => singleAsset(r.token_assets)?.mint).filter(Boolean))] as string[];
  const entries = await Promise.all(
    mints.map(async (mint) => [mint, await liveMarketForMint(mint)] as const),
  );
  return new Map(entries);
}

export async function getReportByIdAdmin(reportId: string): Promise<ReportJson | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("token_research_reports")
    .select(REPORT_LIST_SELECT)
    .eq("id", reportId)
    .eq("status", "active")
    .maybeSingle();

  if (error || !data) return null;
  const row = data as ResearchReportRow;
  const mint = singleAsset(row.token_assets)?.mint;
  const live = mint ? await liveMarketForMint(mint) : null;
  return reportRowToJson(row, live);
}

export async function listActiveReportsAdmin(options?: {
  limit?: number;
  liveMarket?: boolean;
}): Promise<ReportJson[]> {
  const limit = options?.limit ?? 50;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("token_research_reports")
    .select(REPORT_LIST_SELECT)
    .eq("status", "active")
    .order("researched_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  const rows = data as ResearchReportRow[];
  const byMint = new Map<string, ResearchReportRow>();
  for (const row of rows) {
    const mint = singleAsset(row.token_assets)?.mint;
    if (!mint || byMint.has(mint)) continue;
    byMint.set(mint, row);
  }
  const unique = [...byMint.values()];
  const markets =
    options?.liveMarket !== false ? await hydrateMarkets(unique) : new Map();

  return unique.map((row) => {
    const mint = singleAsset(row.token_assets)?.mint;
    const live = mint ? markets.get(mint) ?? null : null;
    return reportRowToJson(row, live);
  });
}