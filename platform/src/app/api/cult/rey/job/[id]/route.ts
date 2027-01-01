import { requireClearedMemberApi } from "@/lib/intelligence/require-cleared-api";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const gate = await requireClearedMemberApi();
  if (!gate.ok) return gate.response;
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const { id } = await ctx.params;
  const admin = createAdminClient();
  const { data: job } = await admin.from("rey_invoke_jobs").select("*").eq("id", id).maybeSingle();
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (job.viewer_id !== gate.auth.userId && gate.auth.profile.role !== "founder") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    id: job.id,
    status: job.status,
    bullets: job.bullets,
    messageId: job.rey_message_id,
    error: job.error,
    latencyMs: job.latency_ms,
    estimatedCostUsd: job.estimated_cost_usd,
  });
}