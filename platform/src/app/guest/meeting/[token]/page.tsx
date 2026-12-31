import { GuestMeetingRoomClient } from "@/components/meetings/guest-meeting-room-client";
import { hasLiveKitServerConfig } from "@/lib/livekit/env";

export default async function GuestMeetingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let liveKitConfigured = false;
  try {
    liveKitConfigured = hasLiveKitServerConfig();
  } catch {
    liveKitConfigured = false;
  }

  return <GuestMeetingRoomClient token={token} liveKitConfigured={liveKitConfigured} />;
}