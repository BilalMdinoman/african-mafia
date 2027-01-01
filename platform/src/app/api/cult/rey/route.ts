import { processReyInvokeJob } from "@/lib/cult/rey/job-worker";
import { reyTriggerAlreadyHandled } from "@/lib/cult/rey/context-engine";
import { getReyConfig } from "@/lib/cult/rey/config";
import { resolveReyProvider } from "@/lib/cult/rey-model";
import { requireClearedMemberApi } from "@/lib/intelligence/require-cleared-api";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { after, NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  question: z.string().min(1).max(4000),
  channelId: z.string().min(1).max(64).optional(),
  triggerType: z.string().max(40).optional(),
  triggerMessageId: z.string().uuid().optional(),
  sync: z.boolean().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(24)
    .optional(),
});

export async function POST(request: Request) {
  const gate = await requireClearedMemberApi();
  if (!gate.ok) return gate.response;

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  }

  const channelId = parsed.data.channelId ?? "general";
  const triggerType = parsed.data.triggerType ?? "mention";

  if (parsed.data.triggerMessageId) {
    const dup = await reyTriggerAlreadyHandled(parsed.data.triggerMessageId);
    if (dup) {
      return NextResponse.json({ participated: false, reason: "already_handled", bullets: [] });
    }
  }

  const config = await getReyConfig();
  if (!config.enabled) {
    return NextResponse.json({
      author: "REY",
      bullets: ["REY is resting — the Founder has paused the House Companion."],
      live: false,
      fallback: true,
    });
  }

  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const admin = createAdminClient();
  const { data: job, error } = await admin
    .from("rey_invoke_jobs")
    .insert({
      channel_id: channelId,
      trigger_message_id: parsed.data.triggerMessageId ?? null,
      trigger_type: triggerType,
      viewer_id: gate.auth.userId,
      question: parsed.data.question,
      status: "pending",
    })
    .select("id")
    .single();

  if (error || !job) {
    return NextResponse.json({ error: "Could not queue REY" }, { status: 500 });
  }

  after(() => processReyInvokeJob(job.id));

  const provider = resolveReyProvider(config);
  return NextResponse.json({
    async: true,
    jobId: job.id,
    author: "REY",
    provider: provider !== "none" ? provider : null,
  });
}