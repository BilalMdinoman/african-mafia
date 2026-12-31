import { grokReportV1Schema } from "@/lib/intelligence/grok-report-schema";
import { logIngestEvent, persistGrokReportV1 } from "@/lib/intelligence/persist-report";
import { requireFounder } from "@/lib/auth/roles";
import { NextResponse } from "next/server";

/**
 * API-key path: founder (or future worker) POSTs the same v1 JSON body as Grok Bot ingest.
 * Grok Bot uses /api/ingest/grok/report with GROK_INGEST_SECRET instead.
 */
export async function POST(request: Request) {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = grokReportV1Schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 });
  }

  const result = await persistGrokReportV1(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await logIngestEvent({
    provider: "grok",
    externalId: parsed.data.externalId ?? null,
    status: "accepted",
    payload: { source: "admin-api", mint: parsed.data.mint },
    reportId: result.reportId,
  });

  return NextResponse.json(result);
}