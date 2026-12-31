"use client";

import { MeetingRoomShell, type MeetingRoomInfo } from "@/components/meetings/meeting-room-shell";
import { operatorInitials, type DeskOperator } from "@/lib/desk-operator";
import { Room, RoomEvent } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatRow } from "@/components/meetings/meeting-room-types";

type ConnState = "idle" | "connecting" | "connected" | "error" | "no_keys";

export function MeetingRoomClient({
  meeting,
  liveKitConfigured,
  operator,
}: {
  meeting: MeetingRoomInfo;
  liveKitConfigured: boolean;
  operator: Pick<DeskOperator, "displayName" | "email" | "avatarUrl">;
}) {
  const localLabel = operator.displayName ?? operatorInitials(operator as DeskOperator);
  const [conn, setConn] = useState<ConnState>(liveKitConfigured ? "idle" : "no_keys");
  const [connError, setConnError] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [micApproved, setMicApproved] = useState(false);
  const [screenShareAllowed, setScreenShareAllowed] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);
  const [chat, setChat] = useState<ChatRow[]>([]);
  const [chatDraft, setChatDraft] = useState("");
  const [queueMine, setQueueMine] = useState<{ status: string; sequence_number: number } | null>(null);
  const [queueUsed, setQueueUsed] = useState(0);
  const [queueMsg, setQueueMsg] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const roomRef = useRef<Room | null>(null);
  const [, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);

  const loadChat = useCallback(async () => {
    const res = await fetch(`/api/meetings/${meeting.id}/messages`);
    if (!res.ok) return;
    const data = (await res.json()) as { messages: ChatRow[] };
    setChat(data.messages);
  }, [meeting.id]);

  const loadQueue = useCallback(async () => {
    if (!participantId || !meeting.speaking_queue_enabled) return;
    const res = await fetch(
      `/api/meetings/${meeting.id}/speaking-requests?participantId=${participantId}`,
    );
    if (!res.ok) return;
    const data = (await res.json()) as {
      mine: { status: string; sequence_number: number } | null;
      requestsUsed: number;
    };
    setQueueMine(data.mine);
    setQueueUsed(data.requestsUsed);
  }, [meeting.id, meeting.speaking_queue_enabled, participantId]);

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

  const connect = useCallback(async () => {
    if (!liveKitConfigured) return;
    setConn("connecting");
    setConnError(null);
    try {
      const res = await fetch(`/api/meetings/${meeting.id}/join-token`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        token?: string;
        serverUrl?: string;
        participantId?: string;
        micApproved?: boolean;
        screenShareAllowed?: boolean;
        isHost?: boolean;
      };
      if (!res.ok) throw new Error(data.error ?? "Could not join");

      setParticipantId(data.participantId ?? null);
      setMicApproved(data.micApproved ?? false);
      setScreenShareAllowed(data.screenShareAllowed ?? false);
      setIsHost(data.isHost ?? false);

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
  }, [liveKitConfigured, meeting.id]);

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
    if (!text || !participantId) return;
    const res = await fetch(`/api/meetings/${meeting.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId, message: text }),
    });
    if (res.ok) {
      setChatDraft("");
      void loadChat();
    }
  }

  async function askToSpeak() {
    if (!participantId) return;
    setQueueMsg(null);
    const res = await fetch(`/api/meetings/${meeting.id}/speaking-requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setQueueMsg(data.error ?? "Could not request");
      return;
    }
    setQueueMsg("Request sent — wait for moderator approval.");
    void loadQueue();
  }

  const room = roomRef.current;
  const memberJoinUrl =
    typeof window !== "undefined" ? `${window.location.origin}/meeting/${meeting.id}` : null;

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
      localAvatarUrl={operator.avatarUrl}
      localLabel={localLabel}
      participantType="member"
      activeSpeakerIds={activeSpeakers}
      chatMessages={chat}
      chatDraft={chatDraft}
      onChatDraftChange={setChatDraft}
      onSendChat={() => void sendChat()}
      onAskToSpeak={() => void askToSpeak()}
      queueMine={queueMine}
      queueUsed={queueUsed}
      queueMessage={queueMsg}
      isHost={isHost}
      memberJoinUrl={memberJoinUrl}
      showGuestInvite={isHost}
    />
  );
}