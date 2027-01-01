import { maybeRefreshChannelSummary } from "@/lib/cult/rey/channel-summary";
import { maybeExtractReyMemory } from "@/lib/cult/rey/memory-extract";
import { createClient } from "@/lib/supabase/server";
import { after, NextResponse } from "next/server";
import { z } from "zod";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const channel = new URL(request.url).searchParams.get("channel") ?? "general";
  const { data, error } = await supabase
    .from("cult_messages")
    .select(
      "id, channel_id, author_id, author_label, body, kind, reply_to, grok_bullets, image_url, reactions, created_at",
    )
    .eq("channel_id", channel)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(400);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ messages: data ?? [], viewerId: user.id });
}

const postSchema = z.object({
  channelId: z.string().min(1).max(64),
  authorLabel: z.string().min(1).max(80),
  body: z.string().max(8000),
  kind: z.enum(["text", "grok", "image", "voice"]).default("text"),
  replyTo: z
    .object({
      id: z.string(),
      author: z.string(),
      preview: z.string(),
    })
    .optional()
    .nullable(),
  grokBullets: z.array(z.string()).optional(),
  imageUrl: z
    .string()
    .max(900_000)
    .refine(
      (v) =>
        v.startsWith("https://") ||
        v.startsWith("http://") ||
        v.startsWith("data:audio/") ||
        v.startsWith("data:image/"),
      { message: "Invalid media URL" },
    )
    .optional()
    .nullable(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid message" }, { status: 400 });

  const isGrok = parsed.data.kind === "grok";
  const { data, error } = await supabase
    .from("cult_messages")
    .insert({
      channel_id: parsed.data.channelId,
      author_id: isGrok ? null : user.id,
      author_label: parsed.data.authorLabel,
      body: parsed.data.body,
      kind: parsed.data.kind,
      reply_to: parsed.data.replyTo ?? null,
      grok_bullets: parsed.data.grokBullets ?? null,
      image_url: parsed.data.imageUrl ?? null,
    })
    .select("id, created_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (!isGrok && parsed.data.kind === "text" && parsed.data.body.trim().length >= 48) {
    after(() => {
      void maybeExtractReyMemory({
        channelId: parsed.data.channelId,
        messageId: data.id,
        authorLabel: parsed.data.authorLabel,
        body: parsed.data.body,
      });
      void maybeRefreshChannelSummary(parsed.data.channelId);
    });
  }

  return NextResponse.json({ id: data.id, createdAt: data.created_at });
}