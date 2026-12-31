"use client";

import Link from "next/link";
import {
  Hand,
  Link2,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Radio,
  Send,
  Users,
  Video,
  VideoOff,
  MessageSquare,
  ListOrdered,
  UserPlus,
} from "lucide-react";
import { Track, type LocalParticipant, type RemoteParticipant } from "livekit-client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChatRow } from "@/components/meetings/meeting-room-types";
import { parseParticipantMeta } from "@/components/meetings/meeting-room-types";

export type MeetingRoomInfo = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  scheduled_start: string;
  timezone: string;
  chat_enabled: boolean;
  speaking_queue_enabled: boolean;
  admission_mode: string;
};

type ConnState = "idle" | "connecting" | "connected" | "error" | "no_keys";

function VideoTile({
  label,
  avatarUrl,
  participant,
  large,
  speaking,
  badge,
}: {
  label: string;
  avatarUrl?: string | null;
  participant?: LocalParticipant | RemoteParticipant | null;
  large?: boolean;
  speaking?: boolean;
  badge?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!participant || !el) return;
    const pub = participant.getTrackPublication(Track.Source.Camera);
    const track = pub?.track;
    if (track && pub?.isMuted === false) {
      track.attach(el);
      return () => {
        track.detach(el);
      };
    }
  }, [participant]);

  useEffect(() => {
    const el = screenRef.current;
    if (!participant || !el) return;
    const pub = participant.getTrackPublication(Track.Source.ScreenShare);
    const track = pub?.track;
    if (track && pub?.isMuted === false) {
      track.attach(el);
      return () => {
        track.detach(el);
      };
    }
  }, [participant]);

  const camPub = participant?.getTrackPublication(Track.Source.Camera);
  const screenPub = participant?.getTrackPublication(Track.Source.ScreenShare);
  const hasScreen = screenPub?.track && screenPub.isMuted === false;
  const hasVideo = camPub?.track && camPub.isMuted === false;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border bg-[var(--am-panel,#11151A)] transition-shadow duration-200 ${
        speaking
          ? "border-emerald-400/70 shadow-[0_0_0_2px_rgba(52,211,153,0.35),0_0_24px_rgba(52,211,153,0.25)]"
          : "border-[var(--am-hairline,#1E252E)]"
      } ${large ? "col-span-2 row-span-2 min-h-[12rem] md:min-h-[18rem]" : ""}`}
    >
      {speaking ? (
        <span className="pointer-events-none absolute inset-0 z-10 animate-pulse rounded-xl ring-2 ring-emerald-400/40 ring-offset-2 ring-offset-[#07090c]" />
      ) : null}
      <div className="flex aspect-video items-center justify-center">
        {hasScreen ? (
          <video ref={screenRef} className="h-full w-full object-contain bg-black" playsInline />
        ) : hasVideo ? (
          <video ref={videoRef} className="h-full w-full object-cover" playsInline />
        ) : avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover opacity-90 md:h-20 md:w-20" />
        ) : (
          <span className="font-mono text-xl text-zinc-600 md:text-2xl">{label.slice(0, 2).toUpperCase()}</span>
        )}
      </div>
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 to-transparent px-3 py-2">
        <p className="truncate text-xs font-medium text-zinc-200 md:text-sm">{label}</p>
        {badge ? (
          <p className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-zinc-500">{badge}</p>
        ) : null}
      </div>
    </div>
  );
}

function personFromParticipant(
  p: LocalParticipant | RemoteParticipant,
  fallbackLabel: string,
): { label: string; avatarUrl?: string | null; badge: string } {
  const meta = parseParticipantMeta(p.metadata);
  const label = meta.displayName || p.name || fallbackLabel;
  const type = meta.participantType === "guest" ? "Guest" : "Member";
  const host = meta.role === "founder" || meta.role === "host" ? " · Host" : "";
  return { label, avatarUrl: meta.avatarUrl, badge: `${type}${host}` };
}

export function MeetingRoomShell({
  meeting,
  connectionState,
  connectionError,
  onConnect,
  onToggleMic,
  onToggleCam,
  onToggleScreen,
  onLeave,
  micOn,
  camOn,
  screenOn,
  micApproved,
  screenShareAllowed,
  localParticipant,
  remoteParticipants,
  localAvatarUrl,
  localLabel,
  participantType,
  activeSpeakerIds,
  chatMessages,
  chatDraft,
  onChatDraftChange,
  onSendChat,
  onAskToSpeak,
  queueMine,
  queueUsed,
  queueMessage,
  isHost,
  exitHref = "/app",
  exitLabel = "Exit desk",
  memberJoinUrl,
  showGuestInvite,
}: {
  meeting: MeetingRoomInfo;
  connectionState: ConnState;
  connectionError?: string | null;
  onConnect?: () => void;
  onToggleMic?: () => void;
  onToggleCam?: () => void;
  onToggleScreen?: () => void;
  onLeave?: () => void;
  micOn?: boolean;
  camOn?: boolean;
  screenOn?: boolean;
  micApproved?: boolean;
  screenShareAllowed?: boolean;
  localParticipant?: LocalParticipant | null;
  remoteParticipants?: RemoteParticipant[];
  localAvatarUrl?: string | null;
  localLabel?: string;
  participantType?: "member" | "guest";
  activeSpeakerIds?: string[];
  chatMessages?: ChatRow[];
  chatDraft?: string;
  onChatDraftChange?: (v: string) => void;
  onSendChat?: () => void;
  onAskToSpeak?: () => void;
  queueMine?: { status: string; sequence_number: number } | null;
  queueUsed?: number;
  queueMessage?: string | null;
  isHost?: boolean;
  exitHref?: string;
  exitLabel?: string;
  memberJoinUrl?: string | null;
  showGuestInvite?: boolean;
}) {
  const [sideTab, setSideTab] = useState<"people" | "chat" | "queue">("people");
  const [copyMsg, setCopyMsg] = useState<string | null>(null);
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const isLive = meeting.status === "live";
  const connected = connectionState === "connected";
  const speakers = new Set(activeSpeakerIds ?? []);
  const typeBadge = participantType === "guest" ? "Guest" : "Member";

  const people = useMemo(() => {
    const list: { key: string; label: string; avatarUrl?: string | null; badge: string; speaking: boolean }[] = [];
    if (connected && localParticipant) {
      list.push({
        key: "local",
        label: localLabel ?? "You",
        avatarUrl: localAvatarUrl,
        badge: `You · ${typeBadge}${isHost ? " · Host" : ""}`,
        speaking: speakers.has(localParticipant.identity),
      });
    } else if (localLabel) {
      list.push({
        key: "local-off",
        label: localLabel,
        avatarUrl: localAvatarUrl,
        badge: `You · ${typeBadge}`,
        speaking: false,
      });
    }
    for (const p of remoteParticipants ?? []) {
      const info = personFromParticipant(p, p.identity);
      list.push({
        key: p.identity,
        ...info,
        speaking: speakers.has(p.identity),
      });
    }
    return list;
  }, [
    connected,
    localParticipant,
    localLabel,
    localAvatarUrl,
    typeBadge,
    isHost,
    remoteParticipants,
    speakers,
  ]);

  async function copyText(text: string, which: "member" | "guest") {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "member") setCopyMsg("Member link copied");
      else setInviteMsg("Guest invite copied");
      window.setTimeout(() => {
        setCopyMsg(null);
        setInviteMsg(null);
      }, 2500);
    } catch {
      if (which === "member") setCopyMsg("Copy failed — select link manually");
      else setInviteMsg("Copy failed");
    }
  }

  async function createGuestInvite() {
    setInviteMsg(null);
    const res = await fetch(`/api/meetings/${meeting.id}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiresInHours: 72 }),
    });
    const data = (await res.json().catch(() => ({}))) as { inviteUrl?: string; error?: string };
    if (!res.ok || !data.inviteUrl) {
      setInviteMsg(data.error ?? "Could not create invite");
      return;
    }
    await copyText(data.inviteUrl, "guest");
  }

  const maxReq = 2;
  const canAskSpeak =
    meeting.speaking_queue_enabled &&
    connected &&
    !micApproved &&
    (queueUsed ?? 0) < maxReq &&
    queueMine?.status !== "waiting";

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--am-surface,#090B0E)] text-[var(--am-ink,#E5E7EB)]">
      <header className="flex shrink-0 flex-col gap-2 border-b border-[var(--am-hairline)] px-3 py-3 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--am-gold)]">
              African Mafia Meeting
            </p>
            {isLive ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] uppercase text-emerald-300">
                <Radio className="h-3 w-3" />
                Live
              </span>
            ) : null}
            <span className="rounded-full border border-white/[0.08] px-2 py-0.5 font-mono text-[9px] uppercase text-zinc-500">
              {typeBadge}
            </span>
          </div>
          <h1 className="truncate text-base font-medium tracking-tight md:text-xl">{meeting.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {memberJoinUrl ? (
            <button
              type="button"
              onClick={() => void copyText(memberJoinUrl, "member")}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] px-3 py-1.5 font-mono text-[9px] uppercase text-zinc-400 hover:text-zinc-200"
            >
              <Link2 className="h-3.5 w-3.5" />
              Copy member link
            </button>
          ) : null}
          {showGuestInvite ? (
            <button
              type="button"
              onClick={() => void createGuestInvite()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--am-gold)]/40 px-3 py-1.5 font-mono text-[9px] uppercase text-[var(--am-gold)]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Guest invite
            </button>
          ) : null}
          <Link
            href={exitHref}
            onClick={onLeave}
            className="shrink-0 rounded-full border border-white/[0.08] px-3 py-1.5 font-mono text-[10px] uppercase text-zinc-500 hover:text-zinc-300"
          >
            {exitLabel}
          </Link>
        </div>
        {copyMsg || inviteMsg ? (
          <p className="font-mono text-[10px] text-emerald-400 md:col-span-2">{copyMsg ?? inviteMsg}</p>
        ) : null}
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex min-h-0 flex-1 flex-col">
          <main className="flex flex-1 flex-col gap-2 bg-[#07090c] p-2 pb-28 md:gap-3 md:p-5 lg:pb-5">
            {connectionState === "no_keys" ? (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-100/90">
                LiveKit keys missing in <code className="text-amber-200">.env.local</code>
              </p>
            ) : null}
            {connectionState === "error" && connectionError ? (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-center text-sm text-rose-200">
                {connectionError}
              </p>
            ) : null}
            {!connected && connectionState !== "no_keys" ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <button
                  type="button"
                  onClick={onConnect}
                  disabled={connectionState === "connecting"}
                  className="rounded-full border border-[var(--am-gold)]/50 bg-[var(--am-gold)]/10 px-6 py-2.5 font-mono text-[11px] uppercase tracking-wider text-[var(--am-gold)] disabled:opacity-50"
                >
                  {connectionState === "connecting" ? "Connecting…" : "Enter meeting room"}
                </button>
                <p className="max-w-sm text-center text-xs text-zinc-600">
                  Joining as <span className="text-zinc-400">{localLabel}</span> ({typeBadge})
                </p>
              </div>
            ) : null}

            <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
              <VideoTile
                label={localLabel ?? "You"}
                avatarUrl={localAvatarUrl}
                participant={localParticipant ?? null}
                large={(remoteParticipants?.length ?? 0) === 0}
                speaking={localParticipant ? speakers.has(localParticipant.identity) : false}
                badge={`${typeBadge}${isHost ? " · Host" : ""}`}
              />
              {(remoteParticipants ?? []).map((p) => {
                const info = personFromParticipant(p, p.identity);
                return (
                  <VideoTile
                    key={p.identity}
                    label={info.label}
                    avatarUrl={info.avatarUrl}
                    participant={p}
                    speaking={speakers.has(p.identity)}
                    badge={info.badge}
                  />
                );
              })}
            </div>

            {meeting.speaking_queue_enabled && connected && !micApproved ? (
              <p className="text-center text-xs text-amber-200/80">
                Mic is moderated — use <strong className="font-normal text-amber-100">Ask to speak</strong> in the
                Queue tab.
              </p>
            ) : null}
          </main>

          <footer className="fixed bottom-0 left-0 right-0 z-20 flex flex-wrap items-center justify-center gap-2 border-t border-[var(--am-hairline)] bg-[var(--am-panel)]/95 px-3 py-3 backdrop-blur-md pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:z-auto lg:bg-[var(--am-panel)]/80">
            <button
              type="button"
              onClick={onToggleMic}
              disabled={!connected || !micApproved}
              title={!micApproved ? "Request mic from Queue tab" : undefined}
              className={`flex h-12 w-12 items-center justify-center rounded-full border ${
                micOn
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-white/[0.08] bg-white/[0.03] text-zinc-500"
              } disabled:opacity-40`}
              aria-label="Microphone"
            >
              {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleCam}
              disabled={!connected}
              className={`flex h-12 w-12 items-center justify-center rounded-full border ${
                camOn
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-white/[0.08] bg-white/[0.03] text-zinc-500"
              } disabled:opacity-40`}
            >
              {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleScreen}
              disabled={!connected || !screenShareAllowed}
              title={screenShareAllowed ? "Share screen" : "Screen share not allowed for this meeting"}
              className={`flex h-12 w-12 items-center justify-center rounded-full border ${
                screenOn
                  ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                  : "border-white/[0.08] bg-white/[0.03] text-zinc-500"
              } disabled:opacity-40`}
            >
              <MonitorUp className="h-4 w-4" />
            </button>
            {canAskSpeak ? (
              <button
                type="button"
                onClick={onAskToSpeak}
                className="flex h-12 items-center gap-2 rounded-full border border-[var(--am-gold)]/45 bg-[var(--am-gold)]/10 px-4 font-mono text-[10px] uppercase text-[var(--am-gold)]"
              >
                <Hand className="h-4 w-4" />
                Ask to speak
              </button>
            ) : null}
            <Link
              href={exitHref}
              onClick={onLeave}
              className="flex h-12 items-center gap-2 rounded-full border border-rose-500/45 bg-rose-500/10 px-4 font-mono text-[10px] uppercase text-rose-300"
            >
              <PhoneOff className="h-4 w-4" />
              Leave
            </Link>
          </footer>
        </div>

        <aside className="flex max-h-[45vh] w-full shrink-0 flex-col border-t border-[var(--am-hairline)] lg:max-h-none lg:w-[22rem] lg:border-l lg:border-t-0">
          <div className="flex border-b border-[var(--am-hairline)]">
            {(
              [
                { id: "people" as const, icon: Users, label: "People" },
                { id: "chat" as const, icon: MessageSquare, label: "Chat" },
                { id: "queue" as const, icon: ListOrdered, label: "Queue" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSideTab(t.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 font-mono text-[9px] uppercase tracking-wider ${
                  sideTab === t.id
                    ? "border-b-2 border-[var(--am-gold)] text-[var(--am-gold)]"
                    : "text-zinc-600"
                }`}
              >
                <t.icon className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {sideTab === "people" ? (
              <ul className="space-y-2 overflow-y-auto p-3 text-sm">
                {people.map((p) => (
                  <li
                    key={p.key}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${
                      p.speaking ? "border-emerald-500/30 bg-emerald-500/5" : "border-white/[0.06] bg-white/[0.02]"
                    }`}
                  >
                    {p.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06] font-mono text-xs text-zinc-500">
                        {p.label.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-zinc-200">{p.label}</p>
                      <p className="font-mono text-[9px] uppercase text-zinc-600">{p.badge}</p>
                    </div>
                  </li>
                ))}
                {!connected ? (
                  <li className="text-xs text-zinc-600">Connect to see live participants.</li>
                ) : null}
              </ul>
            ) : null}

            {sideTab === "chat" ? (
              meeting.chat_enabled ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex-1 space-y-2 overflow-y-auto p-3">
                    {(chatMessages ?? []).length === 0 ? (
                      <p className="text-xs text-zinc-600">No messages yet. Say hello.</p>
                    ) : (
                      (chatMessages ?? []).map((m) => {
                        const who = m.meeting_participants?.display_name ?? "Unknown";
                        const tag =
                          m.meeting_participants?.participant_type === "guest" ? "Guest" : "Member";
                        return (
                          <div key={m.id} className="rounded-lg border border-white/[0.06] px-3 py-2">
                            <p className="font-mono text-[9px] uppercase text-zinc-500">
                              {who} · {tag}
                            </p>
                            <p className="mt-1 break-words text-sm text-zinc-300">{m.message}</p>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="flex gap-2 border-t border-[var(--am-hairline)] p-2">
                    <input
                      type="text"
                      value={chatDraft ?? ""}
                      onChange={(e) => onChatDraftChange?.(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          onSendChat?.();
                        }
                      }}
                      disabled={!connected}
                      placeholder={connected ? "Message the room…" : "Join to chat"}
                      className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={onSendChat}
                      disabled={!connected || !(chatDraft ?? "").trim()}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--am-gold)]/40 text-[var(--am-gold)] disabled:opacity-40"
                      aria-label="Send"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="p-3 text-sm text-zinc-600">Chat is off for this meeting.</p>
              )
            ) : null}

            {sideTab === "queue" ? (
              meeting.speaking_queue_enabled ? (
                <div className="space-y-3 overflow-y-auto p-3 text-sm">
                  {micApproved ? (
                    <p className="text-emerald-300/90">You can use your microphone.</p>
                  ) : queueMine?.status === "waiting" ? (
                    <p className="text-zinc-300">
                      You are in the queue
                      {queueMine.sequence_number ? ` (#${queueMine.sequence_number})` : ""}. Wait for the host to
                      approve.
                    </p>
                  ) : (
                    <p className="text-zinc-500">
                      Request the floor when you want to speak. You have {maxReq - (queueUsed ?? 0)} of {maxReq}{" "}
                      requests left.
                    </p>
                  )}
                  {queueMessage ? <p className="text-xs text-[var(--am-gold)]">{queueMessage}</p> : null}
                  {canAskSpeak ? (
                    <button
                      type="button"
                      onClick={onAskToSpeak}
                      className="w-full rounded-xl border border-[var(--am-gold)]/45 bg-[var(--am-gold)]/10 py-2.5 font-mono text-[10px] uppercase text-[var(--am-gold)]"
                    >
                      Ask to speak
                    </button>
                  ) : null}
                </div>
              ) : (
                <p className="p-3 text-sm text-zinc-600">Open discussion — mic not moderated.</p>
              )
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}