import { grokReportV1Schema } from "@/lib/intelligence/grok-report-schema";
import { logIngestEvent, persistGrokReportV1 } from "@/lib/intelligence/persist-report";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function authorize(request: Request): boolean {
  const secret = process.env.GROK_INGEST_SECRET?.trim();
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  if (auth === `Bearer ${secret}`) return true;
  const key = request.headers.get("x-ingest-key");
  return key === secret;
}

export async function POST(request: Request) {
  if (!process.env.GROK_INGEST_SECRET?.trim()) {
    return NextResponse.json(
      { error: "GROK_INGEST_SECRET not configured on server" },
      { status: 503 },
    );
  }
  if (!authorize(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    await logIngestEvent({
      provider: "grok",
      status: "rejected",
      errorMessage: "Invalid JSON",
    });
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = grokReportV1Schema.safeParse(raw);
  if (!parsed.success) {
    await logIngestEvent({
      provider: "grok",
      status: "rejected",
      errorMessage: parsed.error.flatten().formErrors.join("; "),
      payload: raw,
    });
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const body = parsed.data;
  const result = await persistGrokReportV1(body);

  if (!result.ok) {
    await logIngestEvent({
      provider: "grok",
      externalId: body.externalId ?? null,
      status: "error",
      errorMessage: result.error,
      payload: raw,
    });
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await logIngestEvent({
    provider: "grok",
    externalId: body.externalId ?? null,
    status: "accepted",
    payload: { mint: body.mint, symbol: body.symbol, duplicate: result.duplicate },
    reportId: result.reportId,
  });

  return NextResponse.json({
    ok: true,
    reportId: result.reportId,
    tokenAssetId: result.tokenAssetId,
    duplicate: result.duplicate,
  });
}