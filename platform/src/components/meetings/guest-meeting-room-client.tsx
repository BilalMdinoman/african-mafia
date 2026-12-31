"use client";

import { MeetingRoomShell, type MeetingRoomInfo } from "@/components/meetings/meeting-room-shell";
import type { ChatRow } from "@/components/meetings/meeting-room-types";
import { Room, RoomEvent } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";

type ConnState = "idle" | "connecting" | "connected" | "error" | "no_keys";

type GuestSession = {
  participantId: string;
  guestId: string;
  displayName: string;
  meetingId: string;
};

const storageKey = (token: string) => `am-guest-session:${token}`;

export function GuestMeetingRoomClient({
  token,
  liveKitConfigured,
}: {
  token: string;
  liveKitConfigured: boolean;
}) {
  const [phase, setPhase] = useState<"loading" | "checkin" | "room" | "error">("loading");
  const [err, setErr] = useState<string | null>(null);
  const [meeting, setMeeting] = useState<MeetingRoomInfo | null>(null);
  const [intendedName, setIntendedName] = useState("");
  const [guestName, setGuestName] = useState("");
  const [session, setSession] = useState<GuestSession | null>(null);

  const [conn, setConn] = useState<ConnState>(liveKitConfigured ? "idle" : "no_keys");
  const [connError, setConnError] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [micApproved, setMicApproved] = useState(false);
  const [screenShareAllowed, setScreenShareAllowed] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);
  const [chat, setChat] = useState<ChatRow[]>([]);
  const [chatDraft, setChatDraft] = useState("");
  const [queueMine, setQueueMine] = useState<{ status: string; sequence_number: number } | null>(null);
  const [queueUsed, setQueueUsed] = useState(0);
  const [queueMsg, setQueueMsg] = useState<string | null>(null);
  const roomRef = useRef<Room | null>(null);
  const [, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch(`/api/guest/meeting/${token}`);
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          meeting?: MeetingRoomInfo;
          invitation?: { intendedName: string | null };
        };
        if (!res.ok) {
          setErr(data.error ?? "Invitation not valid");
          setPhase("error");
          return;
        }
        setMeeting(data.meeting!);
        setIntendedName(data.invitation?.intendedName ?? "");
        setGuestName(data.invitation?.intendedName ?? "");

        const raw = sessionStorage.getItem(storageKey(token));
        if (raw) {
          const parsed = JSON.parse(raw) as GuestSession;
          if (parsed.meetingId === data.meeting!.id) {
            setSession(parsed);
            setPhase("room");
            return;
          }
        }
        setPhase("checkin");
      } catch {
        setErr("Could not load invitation");
        setPhase("error");
      }
    })();
  }, [token]);

  const messagesUrl = `/api/guest/meeting/${token}/messages`;

  const loadChat = useCallback(async () => {
    const res = await fetch(messagesUrl);
    if (!res.ok) return;
    const data = (await res.json()) as { messages: ChatRow[] };
    setChat(data.messages);
  }, [messagesUrl]);

  const loadQueue = useCallback(async () => {
    if (!session?.participantId || !meeting?.speaking_queue_enabled) return;
    const res = await fetch(
      `/api/guest/meeting/${token}/speaking-requests?participantId=${session.participantId}`,
    );
    if (!res.ok) return;
    const data = (await res.json()) as {
      mine: { status: string; sequence_number: number } | null;
      requestsUsed: number;
    };
    setQueueMine(data.mine);
    setQueueUsed(data.requestsUsed);
  }, [token, session?.participantId, meeting?.speaking_queue_enabled]);

  useEffect(() => {
    if (conn !== "connected") return;
    void loadChat();
    const id = window.setInterval(() => void loadChat(), 2500);
    return () => window.clearInterval(id);
  }, [conn, loadChat]);

  useEffect(() => {
    if (conn !== "connected") return;
    void loadQueue();
    const id = window.setInterval(() => void loadQueue(), 3000);
    return () => window.clearInterval(id);
  }, [conn, loadQueue]);

  async function checkIn() {
    const name = guestName.trim();
    if (!name) return;
    setErr(null);
    const res = await fetch(`/api/guest/meeting/${token}/checkin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestName: name }),
    });
    const data = (await res.json().catch(() => ({}))) as GuestSession & { error?: string };
    if (!res.ok) {
      setErr(data.error ?? "Check-in failed");
      return;
    }
    const next: GuestSession = {
      participantId: data.participantId,
      guestId: data.guestId,
      displayName: data.displayName,
      meetingId: data.meetingId,
    };
    sessionStorage.setItem(storageKey(token), JSON.stringify(next));
    setSession(next);
    setPhase("room");
  }

  const connect = useCallback(async () => {
    if (!liveKitConfigured || !session) return;
    setConn("connecting");
    setConnError(null);
    try {
      const res = await fetch(`/api/guest/meeting/${token}/join-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: session.participantId,
          guestId: session.guestId,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        token?: string;
        serverUrl?: string;
        micApproved?: boolean;
        screenShareAllowed?: boolean;
      };
      if (!res.ok) throw new Error(data.error ?? "Could not join");

      setMicApproved(data.micApproved ?? false);
      setScreenShareAllowed(data.screenShareAllowed ?? false);

      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;
      const refresh = () => {
        setActiveSpeakers(room.activeSpeakers.map((p) => p.identity));
        bump();
      };
      room.on(RoomEvent.Connected, refresh);
      room.on(RoomEvent.ParticipantConnected, refresh);
      room.on(RoomEvent.ParticipantDisconnected, refresh);
      room.on(RoomEvent.ActiveSpeakersChanged, refresh);
      room.on(RoomEvent.LocalTrackPublished, refresh);
      room.on(RoomEvent.LocalTrackUnpublished, refresh);
      room.on(RoomEvent.Disconnected, () => {
        setConn("idle");
        refresh();
      });

      await room.connect(data.serverUrl!, data.token!);
      setConn("connected");
      refresh();
    } catch (e) {
      setConn("error");
      setConnError(e instanceof Error ? e.message : "Connection failed");
    }
  }, [liveKitConfigured, session, token]);

  const leave = useCallback(() => {
    void roomRef.current?.disconnect();
    roomRef.current = null;
    setMicOn(false);
    setCamOn(false);
    setScreenOn(false);
    setConn(liveKitConfigured ? "idle" : "no_keys");
    bump();
  }, [liveKitConfigured]);

  useEffect(() => () => void roomRef.current?.disconnect(), []);

  async function toggleMic() {
    const room = roomRef.current;
    if (!room || !micApproved) return;
    const next = !micOn;
    await room.localParticipant.setMicrophoneEnabled(next);
    setMicOn(next);
    bump();
  }

  async function toggleCam() {
    const room = roomRef.current;
    if (!room) return;
    const next = !camOn;
    await room.localParticipant.setCameraEnabled(next);
    setCamOn(next);
    bump();
  }

  async function toggleScreen() {
    const room = roomRef.current;
    if (!room || !screenShareAllowed) return;
    const next = !screenOn;
    await room.localParticipant.setScreenShareEnabled(next);
    setScreenOn(next);
    bump();
  }

  async function sendChat() {
    const text = chatDraft.trim();
    if (!text || !session) return;
    const res = await fetch(messagesUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        participantId: session.participantId,
        guestId: session.guestId,
        message: text,
      }),
    });
    if (res.ok) {
      setChatDraft("");
      void loadChat();
    }
  }

  async function askToSpeak() {
    if (!session) return;
    setQueueMsg(null);
    const res = await fetch(`/api/guest/meeting/${token}/speaking-requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        participantId: session.participantId,
        guestId: session.guestId,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setQueueMsg(data.error ?? "Could not request");
      return;
    }
    setQueueMsg("Request sent — wait for moderator approval.");
    void loadQueue();
  }

  if (phase === "loading") {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#090B0E] text-zinc-500">
        Loading invitation…
      </div>
    );
  }

  if (phase === "error" || !meeting) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#090B0E] px-4">
        <div className="max-w-md rounded-2xl border border-white/[0.08] p-6 text-center text-zinc-300">
          <p className="font-mono text-xs uppercase text-rose-400">Guest access</p>
          <h1 className="mt-2 text-lg text-zinc-100">{err ?? "Unavailable"}</h1>
        </div>
      </div>
    );
  }

  if (phase === "checkin") {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#090B0E] px-4">
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#11151A] p-6">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--am-gold)]">Guest invitation</p>
          <h1 className="mt-2 text-xl text-zinc-100">{meeting.title}</h1>
          <p className="mt-2 text-sm text-zinc-500">You are joining as a guest — not a full member account.</p>
          <label className="mt-6 block">
            <span className="font-mono text-[10px] uppercase text-zinc-500">Your name</span>
            <input
              className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm text-zinc-200"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={intendedName || "Guest name"}
            />
          </label>
          {err ? <p className="mt-2 text-sm text-rose-300">{err}</p> : null}
          <button
            type="button"
            onClick={() => void checkIn()}
            className="mt-6 w-full rounded-full border border-[var(--am-gold)]/50 bg-[var(--am-gold)]/10 py-2.5 font-mono text-[11px] uppercase text-[var(--am-gold)]"
          >
            Continue to meeting
          </button>
        </div>
      </div>
    );
  }

  const room = roomRef.current;
  const displayName = session?.displayName ?? "Guest";

  return (
    <MeetingRoomShell
      meeting={meeting}
      connectionState={conn}
      connectionError={connError}
      onConnect={() => void connect()}
      onLeave={leave}
      onToggleMic={() => void toggleMic()}
      onToggleCam={() => void toggleCam()}
      onToggleScreen={() => void toggleScreen()}
      micOn={micOn}
      camOn={camOn}
      screenOn={screenOn}
      micApproved={micApproved}
      screenShareAllowed={screenShareAllowed}
      localParticipant={room?.localParticipant ?? null}
      remoteParticipants={room ? Array.from(room.remoteParticipants.values()) : []}
      localLabel={displayName}
      participantType="guest"
      activeSpeakerIds={activeSpeakers}
      chatMessages={chat}
      chatDraft={chatDraft}
      onChatDraftChange={setChatDraft}
      onSendChat={() => void sendChat()}
      onAskToSpeak={() => void askToSpeak()}
      queueMine={queueMine}
      queueUsed={queueUsed}
      queueMessage={queueMsg}
      exitHref="/"
      exitLabel="Leave"
    />
  );
}