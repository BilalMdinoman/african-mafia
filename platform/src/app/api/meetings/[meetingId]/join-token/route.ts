import { avatarPublicUrl } from "@/lib/avatars";
import { memberLiveKitIdentity } from "@/lib/meetings/identities";
import { buildPublishSources } from "@/lib/meetings/livekit-grants";
import { livekitRoomName } from "@/lib/livekit/rooms";
import { ensureMemberParticipant } from "@/lib/meetings/session";
import {
  getLiveKitApiKey,
  getLiveKitApiSecret,
  getLiveKitUrl,
  hasLiveKitServerConfig,
} from "@/lib/livekit/env";
import { createClient } from "@/lib/supabase/server";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { NextResponse } from "next/server";

type Ctx = { params: Promise<{ meetingId: string }> };

export async function POST(_request: Request, { params }: Ctx) {
  const { meetingId } = await params;
  if (!hasLiveKitServerConfig()) {
    return NextResponse.json({ error: "LiveKit not configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: meeting, error } = await supabase
    .from("meetings")
    .select(
      "id, title, status, livekit_room_name, host_id, speaking_queue_enabled, screen_share_enabled, members_may_share_screen",
    )
    .eq("id", meetingId)
    .maybeSingle();

  if (error || !meeting) {
    return NextResponse.json({ error: "Meeting not found or access denied" }, { status: 404 });
  }
  if (meeting.status === "cancelled" || meeting.status === "completed") {
    return NextResponse.json({ error: "Meeting ended" }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_path, role")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    profile?.display_name?.trim() || user.email?.split("@")[0] || "Member";
  const participantId = await ensureMemberParticipant({
    meetingId,
    userId: user.id,
    displayName,
  });

  const roomName = meeting.livekit_room_name ?? livekitRoomName(meetingId);
  const wsUrl = getLiveKitUrl();
  const host = wsUrl.replace("wss://", "https://");
  const rooms = new RoomServiceClient(host, getLiveKitApiKey(), getLiveKitApiSecret());

  try {
    await rooms.createRoom({ name: roomName, emptyTimeout: 60 * 30, maxParticipants: 100 });
  } catch {
    /* exists */
  }

  if (!meeting.livekit_room_name) {
    await supabase.from("meetings").update({ livekit_room_name: roomName }).eq("id", meetingId);
  }

  const isHost = meeting.host_id === user.id;
  const micApproved = isHost || !meeting.speaking_queue_enabled;
  const sources = buildPublishSources({
    isHost,
    speakingQueue: meeting.speaking_queue_enabled,
    screenShareEnabled: meeting.screen_share_enabled,
    mayShareScreen: meeting.members_may_share_screen,
    micApproved,
  });

  const identity = memberLiveKitIdentity(user.id);
  const at = new AccessToken(getLiveKitApiKey(), getLiveKitApiSecret(), {
    identity,
    name: displayName,
    ttl: "2h",
    metadata: JSON.stringify({
      role: isHost ? "host" : (profile?.role ?? "member"),
      participantType: "member",
      displayName,
      avatarUrl: avatarPublicUrl(profile?.avatar_path),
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

  const token = await at.toJwt();

  return NextResponse.json({
    token,
    serverUrl: wsUrl,
    roomName,
    displayName,
    participantId,
    participantType: "member" as const,
    isHost,
    micApproved,
    screenShareAllowed:
      meeting.screen_share_enabled && (isHost || meeting.members_may_share_screen),
  });
}