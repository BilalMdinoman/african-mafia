import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";

export async function replyAnchorForCultMessage(
  messageId: string,
): Promise<{ id: string; author: string; preview: string } | null> {
  if (!hasServiceRoleEnv()) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("cult_messages")
    .select("id, author_label, body")
    .eq("id", messageId)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    author: data.author_label,
    preview: (data.body ?? "").slice(0, 48),
  };
}

export async function persistReyCultMessage(opts: {
  channelId: string;
  bullets: string[];
  replyTo?: { id: string; author: string; preview: string } | null;
}): Promise<string | null> {
  if (!hasServiceRoleEnv()) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("cult_messages")
    .insert({
      channel_id: opts.channelId,
      author_id: null,
      author_label: "REY",
      body: opts.bullets[0] ?? "",
      kind: "grok",
      reply_to: opts.replyTo ?? null,
      grok_bullets: opts.bullets,
    })
    .select("id")
    .single();
  if (error) return null;
  return data.id;
}