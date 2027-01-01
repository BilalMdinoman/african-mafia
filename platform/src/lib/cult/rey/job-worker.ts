import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { runReyInvokePipeline } from "@/lib/cult/rey/run-invoke-pipeline";

export async function processReyInvokeJob(jobId: string): Promise<void> {
  if (!hasServiceRoleEnv()) return;
  const admin = createAdminClient();
  const { data: job } = await admin.from("rey_invoke_jobs").select("*").eq("id", jobId).maybeSingle();
  if (!job || job.status !== "pending") return;

  await admin
    .from("rey_invoke_jobs")
    .update({ status: "processing" })
    .eq("id", jobId);

  try {
    const result = await runReyInvokePipeline({
      channelId: job.channel_id,
      question: job.question,
      triggerType: job.trigger_type,
      triggerMessageId: job.trigger_message_id ?? undefined,
      viewerId: job.viewer_id,
    });

    await admin
      .from("rey_invoke_jobs")
      .update({
        status: "done",
        bullets: result.bullets,
        rey_message_id: result.reyMessageId,
        latency_ms: result.latencyMs,
        estimated_input_tokens: result.estimatedInputTokens,
        estimated_output_tokens: result.estimatedOutputTokens,
        estimated_cost_usd: result.estimatedCostUsd,
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);
  } catch (e) {
    await admin
      .from("rey_invoke_jobs")
      .update({
        status: "failed",
        error: e instanceof Error ? e.message : "invoke_failed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);
  }
}