import { createAdminClient } from "@/lib/supabase/admin";
import { memberLiveKitIdentity, guestLiveKitIdentity } from "@/lib/meetings/identities";

export async function ensureMemberParticipant(args: {
  meetingId: string;
  userId: string;
  displayName: string;
}) {
  const admin = createAdminClient();
  const identity = memberLiveKitIdentity(args.userId);

  const { data: existing } = await admin
    .from("meeting_participants")
    .select("id")
    .eq("meeting_id", args.meetingId)
    .eq("member_id", args.userId)
    .is("left_at", null)
    .maybeSingle();

  if (existing) {
    await admin
      .from("meeting_participants")
      .update({
        display_name: args.displayName,
        connection_status: "connected",
        admission_status: "admitted",
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
    return existing.id as string;
  }

  const { data, error } = await admin
    .from("meeting_participants")
    .insert({
      meeting_id: args.meetingId,
      participant_type: "member",
      member_id: args.userId,
      display_name: args.displayName,
      livekit_identity: identity,
      admission_status: "admitted",
      connection_status: "connected",
      joined_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return data.id as string;
}

export async function ensureGuestParticipant(args: {
  meetingId: string;
  guestId: string;
  displayName: string;
}) {
  const admin = createAdminClient();
  const identity = guestLiveKitIdentity(args.guestId);

  const { data: existing } = await admin
    .from("meeting_participants")
    .select("id")
    .eq("meeting_id", args.meetingId)
    .eq("guest_id", args.guestId)
    .maybeSingle();

  if (existing) {
    await admin
      .from("meeting_participants")
      .update({
        display_name: args.displayName,
        connection_status: "connected",
        admission_status: "admitted",
        joined_at: new Date().toISOString(),
        left_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
    return existing.id as string;
  }

  const { data, error } = await admin
    .from("meeting_participants")
    .insert({
      meeting_id: args.meetingId,
      participant_type: "guest",
      guest_id: args.guestId,
      display_name: args.displayName,
      livekit_identity: identity,
      admission_status: "admitted",
      connection_status: "connected",
      joined_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return data.id as string;
}