import { getReportByIdAdmin } from "@/lib/intelligence/reports-service";
import { requireClearedMemberApi } from "@/lib/intelligence/require-cleared-api";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const gate = await requireClearedMemberApi();
  if (!gate.ok) return gate.response;

  const { id } = await params;
  const report = await getReportByIdAdmin(id);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, report });
}