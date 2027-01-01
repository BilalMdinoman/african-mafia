import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";

export type ReyParticipationMode = "quiet" | "normal" | "social";
export type ReyModelProvider = "auto" | "groq" | "xai";
export type ReyMemoryVisibility = "house" | "founder_only";

export type ReyConfig = {
  enabled: boolean;
  participation_mode: ReyParticipationMode;
  cooldown_seconds: number;
  auto_max_per_channel_hour: number;
  personality_notes: string | null;
  model_provider: ReyModelProvider;
  model_id: string | null;
  model_temperature: number;
  auto_memory_enabled: boolean;
  auto_memory_visibility: ReyMemoryVisibility;
  auto_join_threshold_normal: number;
  auto_join_threshold_social: number;
  knowledge_wire: boolean;
  knowledge_bagman: boolean;
  knowledge_meetings: boolean;
  knowledge_social: boolean;
};

const DEFAULTS: ReyConfig = {
  enabled: true,
  participation_mode: "quiet",
  cooldown_seconds: 90,
  auto_max_per_channel_hour: 6,
  personality_notes: null,
  model_provider: "auto",
  model_id: null,
  model_temperature: 0.55,
  auto_memory_enabled: true,
  auto_memory_visibility: "house",
  auto_join_threshold_normal: 5,
  auto_join_threshold_social: 3,
  knowledge_wire: true,
  knowledge_bagman: true,
  knowledge_meetings: true,
  knowledge_social: true,
};

export async function getReyConfig(): Promise<ReyConfig> {
  if (!hasServiceRoleEnv()) return DEFAULTS;
  const admin = createAdminClient();
  const { data } = await admin.from("rey_config").select("*").eq("id", 1).maybeSingle();
  if (!data) return DEFAULTS;
  return {
    enabled: data.enabled,
    participation_mode: data.participation_mode as ReyParticipationMode,
    cooldown_seconds: data.cooldown_seconds,
    auto_max_per_channel_hour: data.auto_max_per_channel_hour,
    personality_notes: data.personality_notes,
    model_provider: (data.model_provider as ReyModelProvider) ?? "auto",
    model_id: data.model_id ?? null,
    model_temperature:
      typeof data.model_temperature === "number" ? data.model_temperature : DEFAULTS.model_temperature,
    auto_memory_enabled: data.auto_memory_enabled ?? true,
    auto_memory_visibility:
      (data.auto_memory_visibility as ReyMemoryVisibility) ?? "house",
    auto_join_threshold_normal: data.auto_join_threshold_normal ?? DEFAULTS.auto_join_threshold_normal,
    auto_join_threshold_social: data.auto_join_threshold_social ?? DEFAULTS.auto_join_threshold_social,
    knowledge_wire: data.knowledge_wire ?? true,
    knowledge_bagman: data.knowledge_bagman ?? true,
    knowledge_meetings: data.knowledge_meetings ?? true,
    knowledge_social: data.knowledge_social ?? true,
  };
}