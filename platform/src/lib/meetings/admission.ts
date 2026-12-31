export type MeetingAdmissionFields = {
  scheduled_start: string;
  admission_opens_minutes_before: number;
  status: string;
};

export function admissionWindowOpen(meeting: MeetingAdmissionFields, nowMs = Date.now()): boolean {
  if (meeting.status === "live") return true;
  if (meeting.status !== "scheduled") return false;
  const start = new Date(meeting.scheduled_start).getTime();
  const opensAt = start - meeting.admission_opens_minutes_before * 60 * 1000;
  return nowMs >= opensAt;
}

export function formatMeetingWhen(iso: string, timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}