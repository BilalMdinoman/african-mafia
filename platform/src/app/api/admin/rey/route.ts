import { requireFounder } from "@/lib/auth/roles";
import {
  envHasGroq,
  envHasXai,
  resolveReyModelId,
  resolveReyProvider,
} from "@/lib/cult/rey-model";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

export async function GET() {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const admin = createAdminClient();
  const [{ data: config }, { data: logs }, { data: memories }] = await Promise.all([
    admin.from("rey_config").select("*").eq("id", 1).maybeSingle(),
    admin
      .from("rey_participation_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40),
    admin
      .from("rey_memories")
      .select("id, scope, channel_id, summary, visibility, origin, created_at")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const fallbackConfig = {
    enabled: true,
    participation_mode: "quiet" as const,
    cooldown_seconds: 90,
    auto_max_per_channel_hour: 6,
    personality_notes: null,
    model_provider: "auto" as const,
    model_id: null,
    model_temperature: 0.55,
    auto_memory_enabled: true,
    auto_memory_visibility: "house" as const,
    auto_join_threshold_normal: 5,
    auto_join_threshold_social: 3,
    knowledge_wire: true,
    knowledge_bagman: true,
    knowledge_meetings: true,
    knowledge_social: true,
  };

  const merged = config
    ? {
        enabled: config.enabled,
        participation_mode: config.participation_mode,
        cooldown_seconds: config.cooldown_seconds,
        auto_max_per_channel_hour: config.auto_max_per_channel_hour,
        personality_notes: config.personality_notes,
        model_provider: config.model_provider ?? "auto",
        model_id: config.model_id ?? null,
        model_temperature: config.model_temperature ?? 0.55,
        auto_memory_enabled: config.auto_memory_enabled ?? true,
        auto_memory_visibility: config.auto_memory_visibility ?? "house",
        auto_join_threshold_normal: config.auto_join_threshold_normal ?? 5,
        auto_join_threshold_social: config.auto_join_threshold_social ?? 3,
        knowledge_wire: config.knowledge_wire ?? true,
        knowledge_bagman: config.knowledge_bagman ?? true,
        knowledge_meetings: config.knowledge_meetings ?? true,
        knowledge_social: config.knowledge_social ?? true,
      }
    : fallbackConfig;

  const effectiveProvider = resolveReyProvider(merged);
  const effectiveModelId = resolveReyModelId(effectiveProvider, merged);

  const rows = logs ?? [];
  const okRows = rows.filter((l) => l.ok);
  const latencies = okRows.map((l) => l.latency_ms).filter((n): n is number => typeof n === "number");
  const avgLatency =
    latencies.length > 0
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : null;

  const dayRows = rows.filter((l) => Date.parse(l.created_at) > Date.now() - 864e5);
  const costSum = dayRows
    .map((l) => Number(l.estimated_cost_usd))
    .filter((n) => Number.isFinite(n))
    .reduce((a, b) => a + b, 0);

  return NextResponse.json({
    config: merged,
    logs: rows,
    memories: memories ?? [],
    provider: effectiveProvider,
    effectiveModelId,
    envKeys: { groq: envHasGroq(), xai: envHasXai() },
    stats: {
      responses24h: rows.filter((l) => Date.parse(l.created_at) > Date.now() - 864e5).length,
      failures24h: rows.filter(
        (l) => !l.ok && Date.parse(l.created_at) > Date.now() - 864e5,
      ).length,
      avgLatencyMs: avgLatency,
      autoMemories24h: (memories ?? []).filter(
        (m) => m.origin === "auto" && Date.parse(m.created_at) > Date.now() - 864e5,
      ).length,
      estimatedCostUsd24h: Math.round(costSum * 1_000_000) / 1_000_000,
    },
  });
}

const patchSchema = z.object({
  enabled: z.boolean().optional(),
  participation_mode: z.enum(["quiet", "normal", "social"]).optional(),
  cooldown_seconds: z.number().int().min(15).max(600).optional(),
  auto_max_per_channel_hour: z.number().int().min(0).max(30).optional(),
  personality_notes: z.string().max(2000).nullable().optional(),
  model_provider: z.enum(["auto", "groq", "xai"]).optional(),
  model_id: z.string().max(120).nullable().optional(),
  model_temperature: z.number().min(0).max(1.5).optional(),
  auto_memory_enabled: z.boolean().optional(),
  auto_memory_visibility: z.enum(["house", "founder_only"]).optional(),
  auto_join_threshold_normal: z.number().int().min(1).max(12).optional(),
  auto_join_threshold_social: z.number().int().min(1).max(12).optional(),
  knowledge_wire: z.boolean().optional(),
  knowledge_bagman: z.boolean().optional(),
  knowledge_meetings: z.boolean().optional(),
  knowledge_social: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  let founder;
  try {
    founder = await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const admin = createAdminClient();
  await admin
    .from("rey_config")
    .update({
      ...parsed.data,
      updated_at: new Date().toISOString(),
      updated_by: founder.id,
    })
    .eq("id", 1);

  return NextResponse.json({ ok: true });
}

const memorySchema = z.object({
  summary: z.string().min(8).max(800),
  scope: z.enum(["house", "channel"]).default("house"),
  channel_id: z.string().max(64).optional().nullable(),
  visibility: z.enum(["house", "founder_only"]).default("house"),
});

export async function POST(request: Request) {
  let founder;
  try {
    founder = await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const parsed = memorySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid memory" }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("rey_memories")
    .insert({
      summary: parsed.data.summary,
      scope: parsed.data.scope,
      channel_id: parsed.data.scope === "channel" ? parsed.data.channel_id : null,
      visibility: parsed.data.visibility,
      origin: "founder",
      created_by: founder.id,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id: data.id });
}

export async function DELETE(request: Request) {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const admin = createAdminClient();
  const { error } = await admin.from("rey_memories").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}