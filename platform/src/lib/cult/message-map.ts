import { normalizeAuthorLabel } from "@/lib/cult/member-call-name";

export type CultMessageRow = {
  id: string;
  channel_id: string;
  author_id: string | null;
  author_label: string;
  body: string;
  kind: "text" | "grok" | "image" | "voice";
  reply_to: { id: string; author: string; preview: string } | null;
  grok_bullets: string[] | null;
  image_url: string | null;
  reactions: Record<string, number> | null;
  created_at: string;
};

export type CultMessageUi = {
  id: string;
  author: string;
  time: string;
  text: string;
  kind: "text" | "grok" | "image" | "voice";
  isYou?: boolean;
  grokBullets?: string[];
  replyTo?: { id: string; author: string; preview: string };
  imageUrl?: string;
  /** Audio data URL or HTTPS URL (stored in image_url for voice kind). */
  voiceUrl?: string;
  voiceSecs?: number;
  reactions?: Record<string, number>;
};

function formatTime(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function mapRowToUi(row: CultMessageRow, viewerId: string): CultMessageUi {
  const isYou = row.author_id === viewerId;
  const author =
    row.kind === "grok" ? "REY" : normalizeAuthorLabel(row.author_label);
  const replyTo = row.reply_to
    ? {
        ...row.reply_to,
        author: normalizeAuthorLabel(row.reply_to.author),
      }
    : undefined;
  const voiceSecs =
    row.kind === "voice"
      ? Number(row.body.match(/(\d+)s/)?.[1]) || undefined
      : undefined;
  const voiceUrl = row.kind === "voice" ? row.image_url ?? undefined : undefined;
  return {
    id: row.id,
    author,
    time: formatTime(row.created_at),
    text: row.body,
    kind: row.kind,
    isYou,
    grokBullets: row.grok_bullets ?? undefined,
    replyTo,
    imageUrl: row.kind === "image" ? row.image_url ?? undefined : undefined,
    voiceUrl,
    voiceSecs,
    reactions: row.reactions ?? undefined,
  };
}