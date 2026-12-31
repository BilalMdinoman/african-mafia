export type ChatRow = {
  id: string;
  message: string;
  created_at: string;
  participant_id: string;
  meeting_participants: { display_name: string; participant_type: string } | null;
};

export function parseParticipantMeta(raw: string | undefined): {
  displayName?: string;
  avatarUrl?: string;
  role?: string;
  participantType?: string;
} {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as {
      displayName?: string;
      avatarUrl?: string;
      role?: string;
      participantType?: string;
    };
  } catch {
    return {};
  }
}