import { requireClearedMemberApi } from "@/lib/intelligence/require-cleared-api";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

const postSchema = z.object({
  reportId: z.string().uuid(),
  mint: z.string().min(20),
  symbol: z.string().max(32).optional(),
  note: z.string().max(500).optional(),
});

export async function GET() {
  const gate = await requireClearedMemberApi();
  if (!gate.ok) return gate.response;

  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ flags: [] });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("bagman_desk_flags")
    .select("id, mint, symbol, status, note, created_at, flagged_by")
    .eq("status", "queued")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error(error);
    return NextResponse.json({ flags: [] });
  }

  return NextResponse.json({ flags: data ?? [] });
}

export async function POST(request: Request) {
  const gate = await requireClearedMemberApi();
  if (!gate.ok) return gate.response;

  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = postSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid flag" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: report } = await admin
    .from("token_research_reports")
    .select("id, token_asset_id")
    .eq("id", parsed.data.reportId)
    .eq("status", "active")
    .maybeSingle();

  if (!report) {
    return NextResponse.json({ error: "Report not on the wire" }, { status: 404 });
  }

  const { data: dupe } = await admin
    .from("bagman_desk_flags")
    .select("id")
    .eq("mint", parsed.data.mint)
    .eq("flagged_by", gate.auth.userId)
    .eq("status", "queued")
    .maybeSingle();

  if (dupe) {
    return NextResponse.json({ ok: true, duplicate: true, flagId: dupe.id });
  }

  const { data: inserted, error } = await admin
    .from("bagman_desk_flags")
    .insert({
      report_id: report.id,
      token_asset_id: report.token_asset_id,
      mint: parsed.data.mint,
      symbol: parsed.data.symbol?.toUpperCase() ?? null,
      flagged_by: gate.auth.userId,
      note: parsed.data.note?.trim() || null,
      status: "queued",
    })
    .select("id")
    .single();

  if (error || !inserted) {
    console.error(error);
    return NextResponse.json({ error: "Could not queue flag" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, flagId: inserted.id });
}