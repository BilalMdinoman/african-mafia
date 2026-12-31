import { z } from "zod";

export const meetingCategorySchema = z.enum([
  "general",
  "business",
  "guest_speaker",
  "educational",
  "private",
  "workshop",
]);

export const meetingPayloadSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(8000).optional(),
  category: meetingCategorySchema.default("general"),
  scheduledStart: z.string().datetime(),
  scheduledEnd: z.string().datetime(),
  timezone: z.string().min(1).max(80).default("Africa/Lagos"),
  hostId: z.string().uuid().optional(),
  admissionMode: z.enum(["direct", "host_approval"]).default("direct"),
  memberVisibility: z.enum(["all_cleared", "roster_only", "founder_only"]).default("all_cleared"),
  status: z.enum(["draft", "scheduled"]).default("draft"),
  admissionOpensMinutesBefore: z.number().int().min(0).max(24 * 60).default(15),
  chatEnabled: z.boolean().default(true),
  speakingQueueEnabled: z.boolean().default(true),
  screenShareEnabled: z.boolean().default(false),
  membersMayShareScreen: z.boolean().default(false),
  guestsMayShareScreen: z.boolean().default(false),
  recordingEnabled: z.boolean().default(false),
  openDiscussionMode: z.boolean().default(false),
});

export const meetingPatchSchema = meetingPayloadSchema.partial().extend({
  status: z.enum(["draft", "scheduled", "live", "completed", "cancelled"]).optional(),
  cancelReason: z.string().max(500).optional(),
});

export type MeetingPayload = z.infer<typeof meetingPayloadSchema>;

export function meetingRowToPayload(row: Record<string, unknown>): MeetingPayload & { id: string } {
  return {
    id: row.id as string,
    title: row.title as string,
    description: (row.description as string) ?? undefined,
    category: row.category as MeetingPayload["category"],
    scheduledStart: row.scheduled_start as string,
    scheduledEnd: row.scheduled_end as string,
    timezone: row.timezone as string,
    hostId: row.host_id as string,
    admissionMode: row.admission_mode as MeetingPayload["admissionMode"],
    memberVisibility: row.member_visibility as MeetingPayload["memberVisibility"],
    status: row.status as "draft" | "scheduled",
    admissionOpensMinutesBefore: row.admission_opens_minutes_before as number,
    chatEnabled: row.chat_enabled as boolean,
    speakingQueueEnabled: row.speaking_queue_enabled as boolean,
    screenShareEnabled: row.screen_share_enabled as boolean,
    membersMayShareScreen: row.members_may_share_screen as boolean,
    guestsMayShareScreen: row.guests_may_share_screen as boolean,
    recordingEnabled: row.recording_enabled as boolean,
    openDiscussionMode: row.open_discussion_mode as boolean,
  };
}