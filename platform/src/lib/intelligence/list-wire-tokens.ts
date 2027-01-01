import { buildWireTokenFromReport } from "@/lib/intelligence/build-wire-token";
import { fetchDexMarketByMint } from "@/lib/market/dexscreener";
import type { WireToken } from "@/lib/wire/types";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  REPORT_LIST_SELECT,
  type ResearchReportRow,
  singleAsset,
} from "./report-rows";

export async function listWireTokensForDesk(limit = 100): Promise<WireToken[]> {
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
  const liveByMint = new Map<string, Awaited<ReturnType<typeof fetchDexMarketByMint>>>();
  await Promise.all(
    unique.map(async (row) => {
      const mint = singleAsset(row.token_assets)?.mint;
      if (!mint) return;
      try {
        liveByMint.set(mint, await fetchDexMarketByMint(mint));
      } catch {
        liveByMint.set(mint, null);
      }
    }),
  );

  return unique.map((r) => {
    const mint = singleAsset(r.token_assets)?.mint;
    const live = mint ? liveByMint.get(mint) ?? null : null;
    const market = live ?? r.market_snapshot;
    return buildWireTokenFromReport({
      id: r.id,
      grade: r.grade as WireToken["grade"],
      desk: r.desk as WireToken["desk"],
      ai_brief: r.ai_brief,
      grade_note: r.grade_note,
      security: r.security as Parameters<typeof buildWireTokenFromReport>[0]["security"],
      market_snapshot: market as Parameters<typeof buildWireTokenFromReport>[0]["market_snapshot"],
      token_assets: singleAsset(r.token_assets),
    });
  });
}