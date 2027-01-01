import { listActiveReportsAdmin } from "@/lib/intelligence/reports-service";
import { requireClearedMemberApi } from "@/lib/intelligence/require-cleared-api";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const gate = await requireClearedMemberApi();
  if (!gate.ok) return gate.response;

  const url = new URL(request.url);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 50));
  const live = url.searchParams.get("live") !== "0";

  const reports = await listActiveReportsAdmin({ limit, liveMarket: live });

  return NextResponse.json({
    ok: true,
    count: reports.length,
    reports,
  });
}