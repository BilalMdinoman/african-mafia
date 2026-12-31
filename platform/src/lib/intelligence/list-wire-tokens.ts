import { buildWireTokenFromReport } from "@/lib/intelligence/build-wire-token";
import type { WireToken } from "@/lib/wire/types";
import { createAdminClient } from "@/lib/supabase/admin";

type TokenAsset = {
  id: string;
  mint: string;
  symbol: string | null;
  name: string | null;
  logo_url: string | null;
};

type ReportQueryRow = {
  id: string;
  grade: WireToken["grade"];
  desk: WireToken["desk"];
  ai_brief: string;
  grade_note: string | null;
  security: Record<string, unknown> | null;
  market_snapshot: Record<string, unknown> | null;
  researched_at: string;
  token_assets: TokenAsset | TokenAsset[] | null;
};

function singleAsset(raw: ReportQueryRow["token_assets"]): TokenAsset | null {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw;
}

export async function listWireTokensForDesk(limit = 100): Promise<WireToken[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("token_research_reports")
    .select(
      `
      id,
      grade,
      desk,
      ai_brief,
      grade_note,
      security,
      market_snapshot,
      researched_at,
      token_assets (
        id,
        mint,
        symbol,
        name,
        logo_url
      )
    `,
    )
    .eq("status", "active")
    .order("researched_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  const rows = data as ReportQueryRow[];
  const byMint = new Map<string, ReportQueryRow>();
  for (const row of rows) {
    const mint = singleAsset(row.token_assets)?.mint;
    if (!mint || byMint.has(mint)) continue;
    byMint.set(mint, row);
  }

  return [...byMint.values()].map((r) =>
    buildWireTokenFromReport({
      id: r.id,
      grade: r.grade,
      desk: r.desk,
      ai_brief: r.ai_brief,
      grade_note: r.grade_note,
      security: r.security as Parameters<typeof buildWireTokenFromReport>[0]["security"],
      market_snapshot: r.market_snapshot as Parameters<
        typeof buildWireTokenFromReport
      >[0]["market_snapshot"],
      token_assets: singleAsset(r.token_assets),
    }),
  );
}