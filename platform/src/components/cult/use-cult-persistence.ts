"use client";

import { createClient } from "@/lib/supabase/client";
import { mapRowToUi, type CultMessageRow, type CultMessageUi } from "@/lib/cult/message-map";
import { useCallback, useEffect, useState } from "react";

export function useCultPersistence(channelId: string) {
  const [viewerId, setViewerId] = useState("");
  const [loading, setLoading] = useState(true);

  const [messages, setMessages] = useState<CultMessageUi[]>([]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/cult/messages?channel=${encodeURIComponent(channelId)}`);
    if (!res.ok) {
      setLoading(false);
      return;
    }
    const data = (await res.json()) as { messages: CultMessageRow[]; viewerId: string };
    setViewerId(data.viewerId);
    const fromDb = data.messages.map((r) => mapRowToUi(r, data.viewerId));
    setMessages((prev) => {
      const streaming = prev.filter((m) => m.id.startsWith("grok-"));
      if (streaming.length === 0) return fromDb;
      const dbIds = new Set(fromDb.map((m) => m.id));
      const kept = streaming.filter((m) => !dbIds.has(m.id));
      return [...fromDb, ...kept];
    });
    setLoading(false);
  }, [channelId]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`cult-${channelId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "cult_messages",
          filter: `channel_id=eq.${channelId}`,
        },
        () => void load(),
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "cult_messages",
          filter: `channel_id=eq.${channelId}`,
        },
        () => void load(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [channelId, load]);

  async function persistMessage(opts: {
    authorLabel: string;
    body: string;
    kind: CultMessageUi["kind"];
    replyTo?: CultMessageUi["replyTo"];
    grokBullets?: string[];
    imageUrl?: string;
    replaceStreamingId?: string;
  }) {
    const res = await fetch("/api/cult/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        channelId,
        authorLabel: opts.authorLabel,
        body: opts.body,
        kind: opts.kind,
        replyTo: opts.replyTo ?? null,
        grokBullets: opts.grokBullets,
        imageUrl: opts.imageUrl,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { id: string };
    if (opts.replaceStreamingId) {
      setMessages((prev) => prev.filter((m) => m.id !== opts.replaceStreamingId));
    }
    await load();
    return data.id;
  }

  async function removeMessage(id: string) {
    if (id.startsWith("you-") || id.startsWith("grok-") || id.startsWith("img-")) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      return;
    }
    setMessages((prev) => prev.filter((m) => m.id !== id));
    const res = await fetch(`/api/cult/messages/${id}`, { method: "DELETE" });
    if (!res.ok) {
      await load();
      return false;
    }
    await load();
    return true;
  }

  return { messages, setMessages, loading, viewerId, persistMessage, removeMessage, reload: load };
}