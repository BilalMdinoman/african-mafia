import type { GrokReportV1 } from "@/lib/intelligence/grok-report-schema";
import { pruneWireActiveTokens } from "@/lib/intelligence/wire-prune";
import { fetchDexMarketByMint } from "@/lib/market/dexscreener";
import { createAdminClient } from "@/lib/supabase/admin";

export type IngestResult =
  | { ok: true; reportId: string; tokenAssetId: string; duplicate: boolean }
  | { ok: false; error: string; status: number };

export async function persistGrokReportV1(body: GrokReportV1): Promise<IngestResult> {
  const admin = createAdminClient();
  const mint = body.mint.trim();

  if (body.externalId) {
    const { data: existing } = await admin
      .from("token_research_reports")
      .select("id, token_asset_id")
      .eq("provider", "grok")
      .eq("external_id", body.externalId)
      .maybeSingle();
    if (existing) {
      return {
        ok: true,
        reportId: existing.id,
        tokenAssetId: existing.token_asset_id,
        duplicate: true,
      };
    }
  }

  const market = await fetchDexMarketByMint(mint);

  const { data: asset, error: assetErr } = await admin
    .from("token_assets")
    .upsert(
      {
        network: "solana",
        mint,
        symbol: body.symbol.toUpperCase(),
        name: body.name,
        logo_url: market?.logoUrl ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "network,mint" },
    )
    .select("id")
    .single();

  if (assetErr || !asset) {
    return { ok: false, error: assetErr?.message ?? "Asset upsert failed", status: 400 };
  }

  await admin
    .from("token_research_reports")
    .update({ status: "superseded" })
    .eq("token_asset_id", asset.id)
    .eq("status", "active");

  const { data: report, error: repErr } = await admin
    .from("token_research_reports")
    .insert({
      token_asset_id: asset.id,
      provider: body.provider,
      provider_version: body.providerVersion ?? null,
      external_id: body.externalId ?? null,
      grade: body.grade,
      desk: body.desk,
      ai_brief: body.aiBrief.trim(),
      grade_note: body.gradeNote?.trim() ?? null,
      supporting_points: body.supportingPoints ?? [],
      risk_points: body.riskPoints ?? [],
      security: body.security ?? null,
      confidence: body.confidence ?? null,
      researched_at: body.researchedAt,
      source_urls: body.sourceUrls ?? [],
      market_snapshot: market,
      status: "active",
    })
    .select("id")
    .single();

  if (repErr || !report) {
    return { ok: false, error: repErr?.message ?? "Report insert failed", status: 400 };
  }

  await pruneWireActiveTokens().catch((e) => console.error("wire prune", e));

  return {
    ok: true,
    reportId: report.id,
    tokenAssetId: asset.id,
    duplicate: false,
  };
}

export async function logIngestEvent(opts: {
  provider: string;
  externalId?: string | null;
  status: "accepted" | "rejected" | "error";
  errorMessage?: string | null;
  payload?: unknown;
  reportId?: string | null;
}) {
  const admin = createAdminClient();
  await admin.from("intelligence_ingest_events").insert({
    provider: opts.provider,
    external_id: opts.externalId ?? null,
    status: opts.status,
    error_message: opts.errorMessage ?? null,
    payload: opts.payload ?? null,
    report_id: opts.reportId ?? null,
  });
}