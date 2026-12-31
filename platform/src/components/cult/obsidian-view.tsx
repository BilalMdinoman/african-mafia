"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  Pin,
  PinOff,
  Plus,
  Reply,
  Search,
  Send,
  Smile,
  Sparkles,
  Trash2,
  X,
  Pencil,
} from "lucide-react";
import { useDeskOperator } from "@/components/desk/desk-operator-context";
import { operatorBadge, operatorCultName, operatorInitials } from "@/lib/desk-operator";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const AI_AUTHOR = "REY";

const BENTO_SHELL =
  "flex h-[calc(100vh-88px)] min-h-[420px] max-w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-[var(--desk-bg-elevated)]/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-md";

type DeskChannel = { id: string; label: string; custom?: boolean };

const DEFAULT_CHANNELS: DeskChannel[] = [
  { id: "general", label: "general" },
  { id: "solana-desk", label: "solana-desk" },
  { id: "alpha-calls", label: "alpha-calls" },
  { id: "intel-terminal", label: "intel-terminal" },
];

const DEFAULT_UNREAD: Record<string, number> = {
  general: 0,
  "solana-desk": 2,
  "alpha-calls": 1,
  "intel-terminal": 0,
};

type CultMessage = {
  id: string;
  author: string;
  time: string;
  text: string;
  kind: "text" | "grok" | "image" | "voice";
  isYou?: boolean;
  grokBullets?: string[];
  replyTo?: { id: string; author: string; preview: string };
  imageUrl?: string;
  voiceSecs?: number;
  reactions?: Record<string, number>;
};

const MEMBERS = [
  { id: "k", name: "K · Lagos", badge: "LAG", status: "Scanning Raydium", online: true },
  { id: "s", name: "S · Nairobi", badge: "NBO", status: "In Desk", online: true },
  { id: "m", name: "M · Dubai", badge: "DXB", status: "In Desk", online: true },
  { id: "you", name: "You · Operator #7", badge: "ADMIN", status: "Comms lead", online: true },
];

const AUTHOR_STYLE: Record<string, { badge: string; gradient: string }> = {
  "LAG · K": { badge: "LAG", gradient: "from-amber-500 to-orange-600" },
  "NBO · S": { badge: "NBO", gradient: "from-emerald-500 to-teal-600" },
  "DXB · M": { badge: "DXB", gradient: "from-sky-500 to-indigo-600" },
  YOU: { badge: "ADMIN", gradient: "from-violet-500 to-fuchsia-600" },
};

const INITIAL_MESSAGES: CultMessage[] = [
  {
    id: "m1",
    author: "LAG · K",
    time: "04:08",
    text: "Wire pushed three new mints. Only JUP passes liquidity gate.",
    kind: "text",
  },
  {
    id: "m2",
    author: "NBO · S",
    time: "04:02",
    text: "Keeping size small until regime confirms. No hero entries.",
    kind: "text",
  },
  {
    id: "m3",
    author: "DXB · M",
    time: "03:51",
    text: "MOB flagged — holder cluster looks synthetic. Pass.",
    kind: "text",
    replyTo: {
      id: "m1",
      author: "LAG · K",
      preview: "Wire pushed three new mints…",
    },
  },
  {
    id: "m4",
    author: "YOU",
    time: "03:44",
    text: "Copy. Bagman updated. Watching NUIT only above $3.2M mcap.",
    kind: "text",
    isYou: true,
  },
  {
    id: "m-grok",
    author: AI_AUTHOR,
    time: "04:09",
    text: "Desk summary — JUP only major passes liquidity gate tonight.",
    kind: "grok",
    grokBullets: [
      "JUP: Grade A · depth $14.1M · desk BUY lane intact.",
      "BONK: WATCH — size small; profit-taking risk into SOL strength.",
      "MOB / NUIT: micro-cap volatility; MOB PASS, NUIT mcap gate $3.2M.",
    ],
  },
];

const DEFAULT_PIN = {
  id: "m1",
  author: "ADMIN",
  text: "No hero entries until regime confirms RISK-ON. Log all fills to Bagman before Cult debate.",
};

const msgEnter = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const } },
};

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function MemberAvatar({
  label,
  gradient,
  size = 32,
  online = false,
  initials,
  imageUrl,
}: {
  label: string;
  gradient: string;
  size?: number;
  online?: boolean;
  initials?: string;
  imageUrl?: string | null;
}) {
  return (
    <span className="relative shrink-0" style={{ width: size, height: size }}>
      <span
        className={`flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-br ${gradient} font-mono text-[10px] font-bold text-white ring-1 ring-white/15`}
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          (initials ?? label).slice(0, 2)
        )}
      </span>
      {online ? (
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--desk-bg-elevated,#11131A)] shadow-[0_0_8px_rgba(16,185,129,0.55)]" />
      ) : null}
    </span>
  );
}

function VoiceWaveform({ playing }: { playing: boolean }) {
  const bars = useMemo(() => Array.from({ length: 28 }, (_, i) => 0.35 + (i % 7) * 0.1), []);
  return (
    <div className="flex h-8 flex-1 items-end gap-0.5">
      {bars.map((h, i) => (
        <motion.span
          key={i}
          className="w-0.5 rounded-full bg-emerald-400/80"
          animate={
            playing
              ? { height: [4, 6 + (i % 5) * 3, 4 + (i % 3) * 2] }
              : { height: 4 + h * 12 }
          }
          transition={
            playing
              ? { repeat: Infinity, duration: 0.45 + (i % 5) * 0.05, ease: "easeInOut" }
              : { duration: 0.2 }
          }
          style={{ minHeight: 4 }}
        />
      ))}
    </div>
  );
}

function VoiceBubble({ secs, id }: { secs: number; id: string }) {
  const [playing, setPlaying] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setTick((x) => (x >= secs ? 0 : x + 1)), 1000);
    return () => clearInterval(t);
  }, [playing, secs]);

  const label = `0:${String(playing ? tick : secs).padStart(2, "0")}`;

  return (
    <button
      type="button"
      onClick={() => setPlaying((p) => !p)}
      className="flex w-full max-w-xs items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-left"
      aria-label={`Voice note ${id}`}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
        {playing ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
      </span>
      <VoiceWaveform playing={playing} />
      <span className="font-mono text-[11px] tabular-nums text-zinc-400">{label}</span>
    </button>
  );
}

function ReyHighlightOverlay({ value }: { value: string }) {
  const parts = value.split(/(@rey)/gi);
  return (
    <div
      className="pointer-events-none absolute inset-0 whitespace-pre-wrap break-words px-3 py-2 text-sm leading-relaxed text-[var(--desk-text,#F4F4F5)]"
      aria-hidden
    >
      {parts.map((part, i) =>
        part.toLowerCase() === "@rey" ? (
          <span key={i} className="rounded bg-[var(--desk-accent-muted)] text-[var(--desk-accent-bright)]">
            @rey
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </div>
  );
}

function parseReyQuery(text: string) {
  const m = text.match(/^@rey\s+([\s\S]+)/i);
  return m?.[1]?.trim() ?? "";
}

function isReySummon(text: string) {
  return /^@rey\b/i.test(text.trim());
}

function slugChannel(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function CultObsidianView() {
  const operator = useDeskOperator();
  const youBadge = operatorBadge(operator);
  const youName = operatorCultName(operator);
  const youInitials = operatorInitials(operator);

  const [channels, setChannels] = useState<DeskChannel[]>(DEFAULT_CHANNELS);
  const [channel, setChannel] = useState("general");
  const [unread, setUnread] = useState<Record<string, number>>(DEFAULT_UNREAD);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [mobileChannelsOpen, setMobileChannelsOpen] = useState(false);
  const [mobileMembersOpen, setMobileMembersOpen] = useState(false);
  const [messages, setMessages] = useState<CultMessage[]>(INITIAL_MESSAGES);
  const [pinned, setPinned] = useState<typeof DEFAULT_PIN | null>(DEFAULT_PIN);
  const [pinCollapsed, setPinCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<CultMessage | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recSecs, setRecSecs] = useState(0);
  const [grokTyping, setGrokTyping] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [hoverMsg, setHoverMsg] = useState<string | null>(null);
  const [tappedMsg, setTappedMsg] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const grokStreamRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const visibleMessages = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) ||
        m.author.toLowerCase().includes(q) ||
        (m.grokBullets?.some((b) => b.toLowerCase().includes(q)) ?? false),
    );
  }, [messages, searchQ]);

  const scrollBottom = useCallback(() => {
    requestAnimationFrame(() => {
      feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
    });
  }, []);

  useEffect(() => {
    scrollBottom();
  }, [messages.length, grokTyping, scrollBottom]);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setRecSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  useEffect(() => {
    return () => {
      if (grokStreamRef.current) clearInterval(grokStreamRef.current);
    };
  }, []);

  const channelLabel = channels.find((c) => c.id === channel)?.label ?? channel;

  function pickChannel(id: string) {
    setChannel(id);
    setUnread((u) => ({ ...u, [id]: 0 }));
    setMobileChannelsOpen(false);
  }

  function createChannel() {
    const slug = slugChannel(newChannelName);
    if (!slug || channels.some((c) => c.id === slug)) return;
    setChannels((prev) => [...prev, { id: slug, label: slug, custom: true }]);
    setUnread((u) => ({ ...u, [slug]: 0 }));
    setChannel(slug);
    setNewChannelName("");
    setCreateChannelOpen(false);
    setMobileChannelsOpen(false);
  }

  function deleteChannel(id: string) {
    const ch = channels.find((c) => c.id === id);
    if (!ch?.custom) return;
    if (!window.confirm(`Delete #${ch.label}? This cannot be undone in demo mode.`)) return;
    setChannels((prev) => prev.filter((c) => c.id !== id));
    setUnread((u) => {
      const next = { ...u };
      delete next[id];
      return next;
    });
    if (channel === id) setChannel("general");
  }

  function summonRey() {
    setDraft((d) => (d.trim() ? `${d.trim()} @rey ` : "@rey "));
    textareaRef.current?.focus();
    setMobileChannelsOpen(false);
  }

  function simulateReyReply(question: string) {
    if (grokStreamRef.current) clearInterval(grokStreamRef.current);
    setGrokTyping(true);
    const bullets = [
      `Query parsed: "${question.slice(0, 80)}${question.length > 80 ? "…" : ""}"`,
      "Wire sync: 5 reports live · JUP BUY · BONK/WATCH · MOB PASS.",
      "Risk: keep size ≤1% book until Social Club regime flips RISK-ON.",
    ];
    const grokId = `grok-${Date.now()}`;
    window.setTimeout(() => {
      setGrokTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: grokId,
          author: AI_AUTHOR,
          time: nowTime(),
          text: bullets[0] ?? "",
          kind: "grok",
          grokBullets: [bullets[0] ?? ""],
        },
      ]);
      let step = 1;
      grokStreamRef.current = setInterval(() => {
        step += 1;
        const nextBullets = bullets.slice(0, Math.min(bullets.length, step));
        setMessages((prev) =>
          prev.map((m) =>
            m.id === grokId
              ? {
                  ...m,
                  grokBullets: nextBullets,
                  text: nextBullets[0] ?? m.text,
                }
              : m,
          ),
        );
        if (step >= bullets.length) {
          if (grokStreamRef.current) clearInterval(grokStreamRef.current);
          grokStreamRef.current = null;
        }
      }, 420);
    }, 700);
  }

  function sendMessage() {
    const text = draft.trim();
    if (!text && !pendingImage) return;

    if (editingId) {
      setMessages((prev) =>
        prev.map((m) => (m.id === editingId ? { ...m, text, time: nowTime() } : m)),
      );
      setEditingId(null);
      setDraft("");
      return;
    }

    const reySummon = isReySummon(text);
    const reyQuestion = reySummon ? parseReyQuery(text) : "";

    if (pendingImage) {
      setMessages((prev) => [
        ...prev,
        {
          id: `img-${Date.now()}`,
          author: "YOU",
          time: nowTime(),
          text: text || "Desk chart attachment",
          kind: "image",
          isYou: true,
          imageUrl: pendingImage,
          replyTo: replyTo
            ? { id: replyTo.id, author: replyTo.author, preview: replyTo.text.slice(0, 48) }
            : undefined,
        },
      ]);
      setPendingImage(null);
    } else if (reySummon && reyQuestion) {
      setMessages((prev) => [
        ...prev,
        {
          id: `you-${Date.now()}`,
          author: "YOU",
          time: nowTime(),
          text,
          kind: "text",
          isYou: true,
          replyTo: replyTo
            ? { id: replyTo.id, author: replyTo.author, preview: replyTo.text.slice(0, 48) }
            : undefined,
        },
      ]);
      simulateReyReply(reyQuestion);
    } else if (text) {
      setMessages((prev) => [
        ...prev,
        {
          id: `you-${Date.now()}`,
          author: "YOU",
          time: nowTime(),
          text,
          kind: "text",
          isYou: true,
          replyTo: replyTo
            ? { id: replyTo.id, author: replyTo.author, preview: replyTo.text.slice(0, 48) }
            : undefined,
        },
      ]);
    }

    setDraft("");
    setReplyTo(null);
  }

  function sendVoiceNote() {
    const secs = Math.max(1, recSecs || 4);
    setMessages((prev) => [
      ...prev,
      {
        id: `voice-${Date.now()}`,
        author: "YOU",
        time: nowTime(),
        text: "Voice note",
        kind: "voice",
        isYou: true,
        voiceSecs: secs,
      },
    ]);
    setRecording(false);
    setRecSecs(0);
  }

  function onComposerKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function react(msgId: string, emoji: string) {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        const reactions = { ...m.reactions };
        reactions[emoji] = (reactions[emoji] ?? 0) + 1;
        return { ...m, reactions };
      }),
    );
  }

  function pinMessage(msg: CultMessage) {
    setPinned({
      id: msg.id,
      author: msg.isYou ? "YOU" : msg.author,
      text: msg.text || msg.grokBullets?.[0] || "Pinned directive",
    });
    setPinCollapsed(false);
  }

  function onImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file?.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setPendingImage(String(reader.result));
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  const channelList = (
    <>
      <motion.div layout className="flex items-center justify-between border-b border-white/[0.06] px-3 py-3">
        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">Channels</p>
        <button
          type="button"
          onClick={() => setCreateChannelOpen((o) => !o)}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-400 hover:text-[var(--desk-text)]"
          aria-label="Create channel"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </motion.div>
      {createChannelOpen ? (
        <motion.div layout className="border-b border-white/[0.06] p-2">
          <input
            value={newChannelName}
            onChange={(e) => setNewChannelName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && createChannel()}
            placeholder="launch-snipes"
            className="w-full rounded-lg border border-white/[0.08] bg-black/20 px-2 py-1.5 font-mono text-xs text-[var(--desk-text)] focus:border-[var(--desk-accent-border)] focus:outline-none"
          />
          <button
            type="button"
            onClick={createChannel}
            className="mt-2 w-full rounded-lg border border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)] py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--desk-accent-text)]"
          >
            Create channel
          </button>
        </motion.div>
      ) : null}
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
        {channels.map((ch) => {
          const active = channel === ch.id;
          const count = unread[ch.id] ?? 0;
          return (
            <div key={ch.id} className="group relative">
              <button
                type="button"
                onClick={() => pickChannel(ch.id)}
                className={`relative flex w-full items-center justify-between rounded-lg px-3 py-2 pr-8 text-left font-mono text-xs transition-colors ${
                  active
                    ? "bg-white/[0.08] text-[var(--desk-text)]"
                    : "text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300"
                }`}
              >
                <span className="truncate"># {ch.label}</span>
                {count > 0 ? (
                  <span className="rounded-full bg-[var(--desk-accent-muted)] px-1.5 py-0.5 text-[10px] text-[var(--desk-accent-text)]">
                    {count}
                  </span>
                ) : null}
              </button>
              {ch.custom ? (
                <button
                  type="button"
                  onClick={() => deleteChannel(ch.id)}
                  className="absolute right-1 top-1/2 hidden -translate-y-1/2 rounded p-1 text-zinc-600 hover:text-rose-400 group-hover:block"
                  aria-label={`Delete ${ch.label}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          );
        })}
      </nav>
      <motion.div layout className="border-t border-white/[0.06] p-2">
        <button
          type="button"
          onClick={summonRey}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-gradient-to-r from-violet-500/15 to-cyan-500/10 py-2.5 font-mono text-[10px] uppercase tracking-wider text-violet-200/90 hover:border-violet-400/40"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Summon REY
        </button>
      </motion.div>
    </>
  );

  const membersList = (
    <ul className="space-y-1 overflow-y-auto p-2">
      {MEMBERS.map((m) => (
        <li key={m.id} className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/[0.03]">
          <MemberAvatar
            label={m.badge}
            gradient="from-zinc-500 to-zinc-700"
            size={36}
            online={m.online}
            initials={m.id === "you" ? youInitials : m.badge.slice(0, 1)}
            imageUrl={m.id === "you" ? operator.avatarUrl : null}
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[var(--desk-text)]">
              {m.id === "you" ? youName : m.name}
            </p>
            <p className="truncate font-mono text-[9px] uppercase tracking-wider text-zinc-600">
              {m.status}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="-mx-4 -mt-2 w-full max-w-[1600px] md:-mx-8">
      <div className={BENTO_SHELL}>
        <aside className="hidden w-56 shrink-0 flex-col border-r border-white/[0.06] lg:flex">
          {channelList}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileChannelsOpen(true)}
              className="flex min-w-0 items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-[var(--desk-text)]"
            >
              <span className="truncate"># {channelLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMembersOpen(true)}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 font-mono text-[10px] text-zinc-400"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              4 online
            </button>
          </div>

          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-3 sm:px-4">
            <div className="min-w-0">
              <h1 className="truncate font-mono text-sm font-medium text-[var(--desk-text)]">
                # {channelLabel}
              </h1>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-600">
                Cleared members · 4 online
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen((o) => !o)}
              className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[10px] uppercase tracking-wider ${
                searchOpen
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-white/[0.08] bg-white/[0.03] text-zinc-500"
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              Search
            </button>
          </header>

          <AnimatePresence>
            {searchOpen ? (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-b border-white/[0.06] px-4"
              >
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Filter messages…"
                  className="my-2 w-full rounded-lg border border-white/[0.08] bg-black/20 px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder:text-zinc-600 focus:border-emerald-500/30 focus:outline-none"
                />
              </motion.div>
            ) : null}
          </AnimatePresence>

          {pinned ? (
            <div className="border-b border-amber-500/15 bg-amber-500/[0.06] px-4 py-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Pin className="h-3.5 w-3.5 text-amber-400/80" />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-amber-200/80">
                      Pinned · {pinned.author}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPinCollapsed((c) => !c)}
                      className="text-zinc-500 hover:text-zinc-300"
                      aria-label={pinCollapsed ? "Expand pin" : "Collapse pin"}
                    >
                      {pinCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  {!pinCollapsed ? (
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">{pinned.text}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setPinned(null)}
                  className="flex items-center gap-1 rounded-md border border-white/[0.08] px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-zinc-500 hover:text-zinc-300"
                >
                  <PinOff className="h-3 w-3" />
                  Unpin
                </button>
              </div>
            </div>
          ) : null}

          <div ref={feedRef} className="flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-4">
            {visibleMessages.map((msg) => {
              const style = AUTHOR_STYLE[msg.author] ?? {
                badge: "AI",
                gradient: "from-violet-500 to-cyan-500",
              };
              const isAi = msg.kind === "grok";
              const alignYou = msg.isYou;
              const showActions = hoverMsg === msg.id || tappedMsg === msg.id;
              const memberOnline = isAi || !alignYou;

              return (
                <motion.article
                  key={msg.id}
                  variants={msgEnter}
                  initial="hidden"
                  animate="show"
                  onMouseEnter={() => setHoverMsg(msg.id)}
                  onMouseLeave={() => setHoverMsg(null)}
                  onClick={() => setTappedMsg((id) => (id === msg.id ? null : msg.id))}
                  className={`group relative flex gap-3 ${alignYou ? "flex-row-reverse" : ""}`}
                >
                  <MemberAvatar
                    label={alignYou ? "ADMIN" : isAi ? "REY" : style.badge}
                    gradient={
                      alignYou
                        ? AUTHOR_STYLE.YOU.gradient
                        : isAi
                          ? "from-violet-500 to-cyan-400"
                          : style.gradient
                    }
                    online={memberOnline || alignYou}
                    initials={alignYou ? youInitials : isAi ? "RE" : style.badge.slice(0, 1)}
                    imageUrl={alignYou ? operator.avatarUrl : null}
                  />

                  <div className={`relative max-w-[min(100%,520px)] ${alignYou ? "items-end" : ""}`}>
                    <AnimatePresence>
                      {showActions ? (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 4 }}
                          className={`absolute z-10 flex gap-0.5 rounded-lg border border-white/[0.1] bg-[#0B0D12]/95 p-0.5 shadow-xl backdrop-blur-md ${
                            alignYou ? "left-0 top-0" : "right-0 top-0"
                          }`}
                        >
                          {["🔥", "✓", "👀"].map((emo) => (
                            <button
                              key={emo}
                              type="button"
                              className="rounded px-1.5 py-1 text-xs hover:bg-white/[0.06]"
                              onClick={() => react(msg.id, emo)}
                              aria-label={`React ${emo}`}
                            >
                              {emo}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
                            onClick={() => {
                              setReplyTo(msg);
                              textareaRef.current?.focus();
                            }}
                            aria-label="Reply"
                          >
                            <Reply className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-amber-200"
                            onClick={() => pinMessage(msg)}
                            aria-label="Pin"
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>
                          {msg.isYou ? (
                            <>
                              <button
                                type="button"
                                className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
                                onClick={() => {
                                  setEditingId(msg.id);
                                  setDraft(msg.text);
                                  textareaRef.current?.focus();
                                }}
                                aria-label="Edit"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-rose-300"
                                onClick={() => setMessages((prev) => prev.filter((m) => m.id !== msg.id))}
                                aria-label="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : null}
                          <button
                            type="button"
                            className="rounded p-1 text-zinc-400 hover:bg-white/[0.06]"
                            aria-label="More reactions"
                          >
                            <Smile className="h-3.5 w-3.5" />
                          </button>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

                    <div
                      className={`flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-wider ${
                        alignYou ? "justify-end" : ""
                      }`}
                    >
                      <span className="text-[var(--desk-text)]">
                        {alignYou ? youName : msg.author}
                      </span>
                      <span className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[9px] uppercase text-zinc-500">
                        {alignYou ? youBadge : isAi ? "REY" : style.badge}
                      </span>
                      <span className="text-zinc-600">{msg.time}</span>
                    </div>

                    <div
                      className={`mt-1.5 rounded-2xl border px-3.5 py-2.5 ${
                        isAi
                          ? "border-violet-500/35 bg-gradient-to-br from-violet-500/[0.08] to-cyan-500/[0.06] shadow-[0_0_32px_-12px_rgba(139,92,246,0.45)]"
                          : alignYou
                            ? "border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)] backdrop-blur-sm"
                            : "border-white/[0.07] bg-white/[0.03]"
                      }`}
                    >
                      {msg.replyTo ? (
                        <div
                          className={`mb-2 flex gap-2 border-l-2 border-emerald-500/40 pl-2 text-xs text-zinc-500 ${
                            alignYou ? "border-emerald-400/50" : ""
                          }`}
                        >
                          <span className="font-mono text-[10px] text-zinc-600">
                            {msg.replyTo.author}
                          </span>
                          <span className="truncate">{msg.replyTo.preview}</span>
                        </div>
                      ) : null}

                      {isAi ? (
                        <div>
                          <span className="mb-2 inline-flex items-center gap-1 rounded-md border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-violet-200">
                            <Sparkles className="h-3 w-3" />
                            REY · desk AI
                          </span>
                          {msg.grokBullets && msg.grokBullets.length > 0 ? (
                            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-zinc-200">
                              {msg.grokBullets.map((b, bi) => (
                                <li key={`${msg.id}-b-${bi}`} className="flex gap-2">
                                  <span className="text-cyan-400/80">•</span>
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-2 text-sm text-zinc-400">Streaming…</p>
                          )}
                        </div>
                      ) : msg.kind === "image" && msg.imageUrl ? (
                        <button
                          type="button"
                          onClick={() => setLightbox(msg.imageUrl!)}
                          className="block overflow-hidden rounded-lg ring-1 ring-white/10"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={msg.imageUrl}
                            alt=""
                            className="max-h-48 w-full object-cover transition hover:opacity-90"
                          />
                        </button>
                      ) : msg.kind === "voice" && msg.voiceSecs ? (
                        <VoiceBubble secs={msg.voiceSecs} id={msg.id} />
                      ) : (
                        <p className="text-sm leading-relaxed text-zinc-200">{msg.text}</p>
                      )}

                      {msg.text && msg.kind === "image" ? (
                        <p className="mt-2 text-xs text-zinc-400">{msg.text}</p>
                      ) : null}
                    </div>

                    {msg.reactions && Object.keys(msg.reactions).length > 0 ? (
                      <div className={`mt-1 flex flex-wrap gap-1 ${alignYou ? "justify-end" : ""}`}>
                        {Object.entries(msg.reactions).map(([emo, n]) => (
                          <span
                            key={emo}
                            className="rounded-full border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px]"
                          >
                            {emo} {n}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </motion.article>
              );
            })}

            {grokTyping ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 font-mono text-[11px] text-violet-300/80"
              >
                <span className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="h-1.5 w-1.5 rounded-full bg-violet-400"
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.15 }}
                    />
                  ))}
                </span>
                REY is typing…
              </motion.div>
            ) : null}
          </div>

          {/* Composer */}
          <footer className="border-t border-white/[0.06] bg-[#0B0D12]/50 p-3 sm:p-4">
            <AnimatePresence>
              {replyTo ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mb-2 flex items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2"
                >
                  <p className="truncate font-mono text-[10px] text-zinc-500">
                    Replying to <span className="text-zinc-300">{replyTo.author}</span> —{" "}
                    {replyTo.text.slice(0, 60)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="text-zinc-500 hover:text-zinc-300"
                    aria-label="Cancel reply"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {editingId ? (
              <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-amber-300/80">
                Editing message — send to save
              </p>
            ) : null}

            {pendingImage ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-2 flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/30 p-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pendingImage} alt="" className="h-12 w-12 rounded object-cover" />
                <span className="flex-1 font-mono text-[10px] text-zinc-500">Image ready to send</span>
                <button type="button" onClick={() => setPendingImage(null)} className="text-zinc-500">
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            ) : null}

            {recording ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mb-2 flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" />
                  <span className="relative h-2.5 w-2.5 rounded-full bg-rose-500" />
                </span>
                <VoiceWaveform playing />
                <span className="font-mono text-xs tabular-nums text-rose-200">
                  0:{String(recSecs).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={sendVoiceNote}
                  className="ml-auto rounded-lg bg-emerald-500/20 px-2 py-1 font-mono text-[10px] uppercase text-emerald-300"
                >
                  Send note
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecording(false);
                    setRecSecs(0);
                  }}
                  className="text-zinc-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            ) : null}

            <motion.div layout className="flex items-center gap-1 rounded-2xl border border-white/[0.08] bg-[var(--desk-surface)]/90 p-1.5 sm:gap-1.5">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onImagePick}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/[0.04] hover:text-[var(--desk-text)]"
                aria-label="Attach image"
              >
                <Plus className="h-4 w-4" />
              </button>

              <div className="relative min-w-0 flex-1">
                <ReyHighlightOverlay value={draft} />
                <textarea
                  ref={textareaRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={onComposerKeyDown}
                  rows={1}
                  placeholder={`Message #${channelLabel} · @rey for desk intel`}
                  className="relative z-[1] max-h-32 w-full resize-none bg-transparent px-2 py-2 text-sm leading-relaxed text-transparent caret-[var(--desk-text)] placeholder:text-zinc-600 focus:outline-none"
                />
              </div>

              <motion.div layout className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (recording) sendVoiceNote();
                    else setRecording(true);
                  }}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    recording
                      ? "bg-rose-500/15 text-rose-300"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-[var(--desk-text)]"
                  }`}
                  aria-label={recording ? "Stop and send voice note" : "Record voice note"}
                >
                  <Mic className="h-4 w-4" />
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={sendMessage}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)] text-[var(--desk-accent-bright)] hover:opacity-90"
                  aria-label="Send"
                >
                  <Send className="h-4 w-4" />
                </motion.button>
              </motion.div>
            </motion.div>
          </footer>
        </section>

        {/* Members */}
        <aside className="hidden w-56 shrink-0 flex-col border-l border-white/[0.06] lg:flex">
          <div className="border-b border-white/[0.06] px-3 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">
              Cleared operators
            </p>
          </div>
          {membersList}
        </aside>
      </div>

      <AnimatePresence>
        {mobileChannelsOpen ? (
          <motion.div className="fixed inset-0 z-[65] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close channels" onClick={() => setMobileChannelsOpen(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-[min(100%,18rem)] flex-col border-r border-white/[0.08] bg-[var(--desk-bg-elevated)] shadow-2xl"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            >
              {channelList}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {mobileMembersOpen ? (
          <motion.div className="fixed inset-0 z-[65] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close members" onClick={() => setMobileMembersOpen(false)} />
            <motion.aside
              className="absolute inset-y-0 right-0 flex w-[min(100%,18rem)] flex-col border-l border-white/[0.08] bg-[var(--desk-bg-elevated)] shadow-2xl"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            >
              <div className="border-b border-white/[0.06] px-3 py-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">Cleared operators</p>
              </div>
              {membersList}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {lightbox ? (
          <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
          >
            <motion.button
              type="button"
              className="absolute right-4 top-4 rounded-full border border-white/10 bg-black/50 p-2 text-zinc-300"
              onClick={() => setLightbox(null)}
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </motion.button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <motion.img
              src={lightbox}
              alt=""
              className="max-h-[85vh] max-w-full rounded-xl object-contain"
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}