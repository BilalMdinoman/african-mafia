import Link from "next/link";
import { MeetingRoomClient } from "@/components/meetings/meeting-room-client";
import { avatarPublicUrl } from "@/lib/avatars";
import { getProfile } from "@/lib/auth/roles";
import { hasLiveKitServerConfig } from "@/lib/livekit/env";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function MeetingRoomPage({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  const { meetingId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/meeting/${meetingId}`);

  const profile = await getProfile();

  const { data: meeting, error } = await supabase
    .from("meetings")
    .select(
      "id, title, status, description, scheduled_start, timezone, chat_enabled, speaking_queue_enabled, admission_mode",
    )
    .eq("id", meetingId)
    .maybeSingle();

  if (error || !meeting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--am-surface,#090B0E)] px-4 text-zinc-300">
        <div className="max-w-md rounded-2xl border border-white/[0.08] p-6 text-center">
          <p className="font-mono text-xs uppercase text-zinc-500">Meeting</p>
          <h1 className="mt-2 text-lg text-zinc-100">Not available</h1>
          <p className="mt-2 text-sm text-zinc-500">
            This meeting does not exist or you are not authorised to view it.
          </p>
          <Link href="/app" className="mt-4 inline-block font-mono text-[10px] uppercase text-[var(--am-gold)]">
            Return to desk
          </Link>
        </div>
      </div>
    );
  }

  if (meeting.status === "cancelled") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--am-surface)] px-4">
        <div className="max-w-md rounded-2xl border border-white/[0.08] p-6 text-center text-zinc-300">
          <h1 className="text-lg text-zinc-100">Meeting cancelled</h1>
          <p className="mt-2 text-sm text-zinc-500">{meeting.title}</p>
          <Link href="/app" className="mt-4 inline-block font-mono text-[10px] uppercase text-[var(--am-gold)]">
            Return to desk
          </Link>
        </div>
      </div>
    );
  }

  let liveKitConfigured = false;
  try {
    liveKitConfigured = hasLiveKitServerConfig();
  } catch {
    liveKitConfigured = false;
  }

  return (
    <MeetingRoomClient
      meeting={meeting}
      liveKitConfigured={liveKitConfigured}
      operator={{
        email: user.email ?? null,
        displayName: profile?.display_name ?? null,
        avatarUrl: avatarPublicUrl(profile?.avatar_path),
      }}
    />
  );
}