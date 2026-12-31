import { hashToken } from "@/lib/membership/refs";
import { guestLiveKitIdentity } from "@/lib/meetings/identities";
import { buildPublishSources } from "@/lib/meetings/livekit-grants";
import { livekitRoomName } from "@/lib/livekit/rooms";
import {
  getLiveKitApiKey,
  getLiveKitApiSecret,
  getLiveKitUrl,
  hasLiveKitServerConfig,
} from "@/lib/livekit/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

type Ctx = { params: Promise<{ token: string }> };

const schema = z.object({
  participantId: z.string().uuid(),
  guestId: z.string().uuid(),
});

export async function POST(request: Request, { params }: Ctx) {
  const { token } = await params;
  if (!hasLiveKitServerConfig()) {
    return NextResponse.json({ error: "LiveKit not configured" }, { status: 503 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const admin = createAdminClient();
  const tokenHash = hashToken(token);
  const { data: inv } = await admin
    .from("meeting_invitations")
    .select("meeting_id, status")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!inv) return NextResponse.json({ error: "Invalid invitation" }, { status: 404 });

  const { data: part } = await admin
    .from("meeting_participants")
    .select("id, guest_id, display_name, meeting_id")
    .eq("id", parsed.data.participantId)
    .eq("guest_id", parsed.data.guestId)
    .maybeSingle();

  if (!part || part.meeting_id !== inv.meeting_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: meeting } = await admin
    .from("meetings")
    .select(
      "id, status, livekit_room_name, speaking_queue_enabled, screen_share_enabled, guests_may_share_screen",
    )
    .eq("id", inv.meeting_id)
    .single();

  if (!meeting || meeting.status === "cancelled") {
    return NextResponse.json({ error: "Meeting ended" }, { status: 400 });
  }

  const roomName = meeting.livekit_room_name ?? livekitRoomName(meeting.id);
  const wsUrl = getLiveKitUrl();
  const host = wsUrl.replace("wss://", "https://");
  const rooms = new RoomServiceClient(host, getLiveKitApiKey(), getLiveKitApiSecret());
  try {
    await rooms.createRoom({ name: roomName, emptyTimeout: 60 * 30, maxParticipants: 100 });
  } catch {
    /* ok */
  }

  const sources = buildPublishSources({
    isHost: false,
    speakingQueue: meeting.speaking_queue_enabled,
    screenShareEnabled: meeting.screen_share_enabled,
    mayShareScreen: meeting.guests_may_share_screen,
    micApproved: !meeting.speaking_queue_enabled,
  });

  const identity = guestLiveKitIdentity(parsed.data.guestId);
  const at = new AccessToken(getLiveKitApiKey(), getLiveKitApiSecret(), {
    identity,
    name: part.display_name,
    ttl: "2h",
    metadata: JSON.stringify({
      role: "guest",
      participantType: "guest",
      displayName: part.display_name,
    }),
  });

  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: sources.length > 0,
    canSubscribe: true,
    canPublishData: true,
    canPublishSources: sources,
  });

  const jwt = await at.toJwt();

  return NextResponse.json({
    token: jwt,
    serverUrl: wsUrl,
    roomName,
    displayName: part.display_name,
    participantId: part.id,
    participantType: "guest" as const,
    micApproved: !meeting.speaking_queue_enabled,
    screenShareAllowed:
      meeting.screen_share_enabled && meeting.guests_may_share_screen,
  });
}