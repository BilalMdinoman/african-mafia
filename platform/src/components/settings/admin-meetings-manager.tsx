"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type Host = { id: string; display_name: string | null; username: string | null; role: string };

type MeetingListRow = {
  id: string;
  title: string;
  status: string;
  category: string;
  scheduled_start: string;
  scheduled_end: string;
  timezone: string;
  host_id: string;
  admission_mode: string;
  member_visibility: string;
};

type MeetingDetail = MeetingListRow & {
  description: string | null;
  admission_opens_minutes_before: number;
  chat_enabled: boolean;
  speaking_queue_enabled: boolean;
  screen_share_enabled: boolean;
  members_may_share_screen: boolean;
  guests_may_share_screen: boolean;
  recording_enabled: boolean;
  open_discussion_mode: boolean;
};

type FormState = {
  title: string;
  description: string;
  category: string;
  status: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  hostId: string;
  admissionMode: string;
  memberVisibility: string;
  admissionOpensMinutesBefore: number;
  chatEnabled: boolean;
  speakingQueueEnabled: boolean;
  screenShareEnabled: boolean;
  membersMayShareScreen: boolean;
  guestsMayShareScreen: boolean;
  recordingEnabled: boolean;
  openDiscussionMode: boolean;
};

const CATEGORIES = [
  { id: "general", label: "General Meeting" },
  { id: "business", label: "Business Discussion" },
  { id: "guest_speaker", label: "Guest Speaker" },
  { id: "educational", label: "Educational Session" },
  { id: "private", label: "Private Discussion" },
  { id: "workshop", label: "Workshop" },
];

const INPUT =
  "w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm text-zinc-200";
const LABEL = "font-mono text-[10px] uppercase tracking-wider text-zinc-500";

function defaultForm(hostId: string): FormState {
  const d = new Date();
  d.setHours(d.getHours() + 2, 0, 0, 0);
  const end = new Date(d.getTime() + 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    title: "",
    description: "",
    category: "general",
    status: "draft",
    date: d.toISOString().slice(0, 10),
    startTime: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    endTime: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
    timezone: "Africa/Lagos",
    hostId,
    admissionMode: "host_approval",
    memberVisibility: "all_cleared",
    admissionOpensMinutesBefore: 15,
    chatEnabled: true,
    speakingQueueEnabled: true,
    screenShareEnabled: false,
    membersMayShareScreen: false,
    guestsMayShareScreen: false,
    recordingEnabled: false,
    openDiscussionMode: false,
  };
}

function toIso(date: string, time: string) {
  return new Date(`${date}T${time}:00`).toISOString();
}

function detailToForm(m: MeetingDetail): FormState {
  const start = new Date(m.scheduled_start);
  const end = new Date(m.scheduled_end);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    title: m.title,
    description: m.description ?? "",
    category: m.category,
    status: m.status === "cancelled" || m.status === "completed" || m.status === "live" ? m.status : m.status,
    date: start.toISOString().slice(0, 10),
    startTime: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
    endTime: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
    timezone: m.timezone,
    hostId: m.host_id,
    admissionMode: m.admission_mode,
    memberVisibility: m.member_visibility,
    admissionOpensMinutesBefore: m.admission_opens_minutes_before,
    chatEnabled: m.chat_enabled,
    speakingQueueEnabled: m.speaking_queue_enabled,
    screenShareEnabled: m.screen_share_enabled,
    membersMayShareScreen: m.members_may_share_screen,
    guestsMayShareScreen: m.guests_may_share_screen,
    recordingEnabled: m.recording_enabled,
    openDiscussionMode: m.open_discussion_mode,
  };
}

function formToPayload(form: FormState) {
  return {
    title: form.title.trim(),
    description: form.description.trim() || undefined,
    category: form.category,
    status: form.status === "draft" || form.status === "scheduled" ? form.status : undefined,
    scheduledStart: toIso(form.date, form.startTime),
    scheduledEnd: toIso(form.date, form.endTime),
    timezone: form.timezone,
    hostId: form.hostId,
    admissionMode: form.admissionMode,
    memberVisibility: form.memberVisibility,
    admissionOpensMinutesBefore: form.admissionOpensMinutesBefore,
    chatEnabled: form.chatEnabled,
    speakingQueueEnabled: form.speakingQueueEnabled,
    screenShareEnabled: form.screenShareEnabled,
    membersMayShareScreen: form.membersMayShareScreen,
    guestsMayShareScreen: form.guestsMayShareScreen,
    recordingEnabled: form.recordingEnabled,
    openDiscussionMode: form.openDiscussionMode,
  };
}

function Checkbox({
  label,
  checked,
  onChange,
  hint,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-white/[0.06] px-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5"
      />
      <span>
        <span className="text-sm text-zinc-300">{label}</span>
        {hint ? <span className="mt-0.5 block text-[10px] text-zinc-600">{hint}</span> : null}
      </span>
    </label>
  );
}

export function AdminMeetingsManager({
  defaultHostId,
  embedded = false,
}: {
  defaultHostId: string;
  embedded?: boolean;
}) {
  const [hosts, setHosts] = useState<Host[]>([]);
  const [meetings, setMeetings] = useState<MeetingListRow[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => defaultForm(defaultHostId));
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const hostMap = useMemo(() => new Map(hosts.map((h) => [h.id, h.display_name || h.username || h.id])), [hosts]);

  const loadMeetings = useCallback(() => {
    void fetch("/api/admin/meetings")
      .then(async (res) => {
        if (!res.ok) throw new Error("load");
        const data = (await res.json()) as { meetings: MeetingListRow[] };
        setMeetings(data.meetings);
      })
      .catch(() => setMsg("Could not load meetings."));
  }, []);

  useEffect(() => {
    void fetch("/api/admin/meetings/hosts")
      .then(async (res) => res.json())
      .then((data: { hosts: Host[] }) => setHosts(data.hosts ?? []));
    loadMeetings();
  }, [loadMeetings]);

  function resetCreate() {
    setEditId(null);
    setForm(defaultForm(defaultHostId));
    setMsg(null);
  }

  async function copyGuestInvite(meetingId: string) {
    setMsg(null);
    const res = await fetch(`/api/admin/meetings/${meetingId}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiresInHours: 72 }),
    });
    const data = (await res.json().catch(() => ({}))) as { inviteUrl?: string; error?: string };
    if (!res.ok || !data.inviteUrl) {
      setMsg(data.error ?? "Could not create guest invite");
      return;
    }
    try {
      await navigator.clipboard.writeText(data.inviteUrl);
      setMsg(`Guest link copied — open in a private browser window to test: ${data.inviteUrl}`);
    } catch {
      setMsg(`Guest link: ${data.inviteUrl}`);
    }
  }

  async function loadForEdit(id: string) {
    setMsg(null);
    const res = await fetch(`/api/admin/meetings/${id}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMsg(data.error ?? "Load failed");
      return;
    }
    setEditId(id);
    setForm(detailToForm(data.meeting as MeetingDetail));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setBusy(true);
    setMsg(null);
    const payload = formToPayload(form);

    const res = editId
      ? await fetch(`/api/admin/meetings/${editId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/admin/meetings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error ?? "Save failed");
      return;
    }
    setMsg(editId ? "Meeting updated." : "Meeting created.");
    loadMeetings();
    if (!editId) resetCreate();
  }

  async function cancelMeeting(id: string) {
    const reason = window.prompt("Cancellation reason (for records):");
    if (!reason) return;
    const res = await fetch(`/api/admin/meetings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled", cancelReason: reason }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error ?? "Cancel failed");
      return;
    }
    loadMeetings();
    if (editId === id) resetCreate();
  }

  async function deleteMeeting(id: string) {
    if (!window.confirm("Delete this meeting record? This cannot be undone.")) return;
    const res = await fetch(`/api/admin/meetings/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error ?? "Delete failed");
      return;
    }
    loadMeetings();
    if (editId === id) resetCreate();
  }

  const readOnly = form.status === "cancelled" || form.status === "completed" || form.status === "live";

  return (
    <div className="space-y-8">
      {!embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/app/admin"
              className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 hover:text-[var(--am-gold)]"
            >
              ← Founder desk
            </Link>
            <h1 className="mt-2 text-xl font-medium text-zinc-100">Meetings management</h1>
            <p className="mt-1 max-w-xl text-sm text-zinc-500">
              Create and manage private desk meetings. Members use the camera button in the header to join.
            </p>
          </div>
          <button
            type="button"
            onClick={resetCreate}
            className="rounded-full border border-white/[0.1] px-4 py-2 font-mono text-[10px] uppercase text-zinc-400"
          >
            New meeting
          </button>
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={resetCreate}
            className="rounded-full border border-[var(--am-gold)]/40 bg-[var(--am-gold)]/10 px-4 py-2 font-mono text-[10px] uppercase text-[var(--am-gold)]"
          >
            Create meeting +
          </button>
        </div>
      )}

      <form onSubmit={(e) => void save(e)} className="space-y-6 rounded-2xl border border-white/[0.08] p-5">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--am-gold)]">
          {editId ? `Edit meeting` : "Create meeting"}
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className={LABEL}>Title</label>
            <input
              className={INPUT}
              value={form.title}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className={LABEL}>Description</label>
            <textarea
              className={INPUT}
              rows={3}
              value={form.description}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div>
            <label className={LABEL}>Category</label>
            <select
              className={INPUT}
              value={form.category}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Publish state</label>
            <select
              className={INPUT}
              value={form.status}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled (visible to members)</option>
            </select>
          </div>
          <div>
            <label className={LABEL}>Date</label>
            <input
              type="date"
              className={INPUT}
              value={form.date}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
          </div>
          <div>
            <label className={LABEL}>Timezone</label>
            <input
              className={INPUT}
              value={form.timezone}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
            />
          </div>
          <div>
            <label className={LABEL}>Start time</label>
            <input
              type="time"
              className={INPUT}
              value={form.startTime}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
            />
          </div>
          <div>
            <label className={LABEL}>End time</label>
            <input
              type="time"
              className={INPUT}
              value={form.endTime}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
            />
          </div>
          <div>
            <label className={LABEL}>Host</label>
            <select
              className={INPUT}
              value={form.hostId}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, hostId: e.target.value }))}
            >
              {hosts.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.display_name || h.username || h.id} ({h.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Admission opens (minutes before start)</label>
            <input
              type="number"
              min={0}
              className={INPUT}
              value={form.admissionOpensMinutesBefore}
              disabled={readOnly}
              onChange={(e) =>
                setForm((f) => ({ ...f, admissionOpensMinutesBefore: Number(e.target.value) }))
              }
            />
          </div>
          <div>
            <label className={LABEL}>Admission mode</label>
            <select
              className={INPUT}
              value={form.admissionMode}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, admissionMode: e.target.value }))}
            >
              <option value="direct">Direct entry after check</option>
              <option value="host_approval">Waiting room — host approves</option>
            </select>
          </div>
          <div>
            <label className={LABEL}>Who can see this meeting</label>
            <select
              className={INPUT}
              value={form.memberVisibility}
              disabled={readOnly}
              onChange={(e) => setForm((f) => ({ ...f, memberVisibility: e.target.value }))}
            >
              <option value="all_cleared">All cleared members</option>
              <option value="roster_only">Roster only (add roster in a later step)</option>
              <option value="founder_only">Founder / host team only</option>
            </select>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Checkbox
            label="Meeting chat enabled"
            checked={form.chatEnabled}
            disabled={readOnly}
            onChange={(v) => setForm((f) => ({ ...f, chatEnabled: v }))}
          />
          <Checkbox
            label="Speaking queue enabled"
            checked={form.speakingQueueEnabled}
            disabled={readOnly}
            onChange={(v) => setForm((f) => ({ ...f, speakingQueueEnabled: v }))}
          />
          <Checkbox
            label="Screen sharing allowed (meeting level)"
            checked={form.screenShareEnabled}
            disabled={readOnly}
            onChange={(v) => setForm((f) => ({ ...f, screenShareEnabled: v }))}
          />
          <Checkbox
            label="Members may share screen"
            checked={form.membersMayShareScreen}
            disabled={readOnly}
            onChange={(v) => setForm((f) => ({ ...f, membersMayShareScreen: v }))}
          />
          <Checkbox
            label="Guests may share screen"
            checked={form.guestsMayShareScreen}
            disabled={readOnly}
            onChange={(v) => setForm((f) => ({ ...f, guestsMayShareScreen: v }))}
          />
          <Checkbox
            label="Recording enabled"
            hint="Infrastructure must be configured; off by default."
            checked={form.recordingEnabled}
            disabled={readOnly}
            onChange={(v) => setForm((f) => ({ ...f, recordingEnabled: v }))}
          />
          <Checkbox
            label="Open discussion mode"
            hint="Moderator exception for multiple speakers — policy flag for room logic."
            checked={form.openDiscussionMode}
            disabled={readOnly}
            onChange={(v) => setForm((f) => ({ ...f, openDiscussionMode: v }))}
          />
        </div>

        {!readOnly ? (
          <button
            type="submit"
            disabled={busy}
            className="rounded-full border border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)] px-5 py-2 font-mono text-[10px] uppercase text-[var(--desk-accent-text)] disabled:opacity-50"
          >
            {editId ? "Save changes" : "Create meeting"}
          </button>
        ) : null}
        {msg ? <p className="text-sm text-zinc-400">{msg}</p> : null}
      </form>

      <section>
        <h2 className="font-mono text-xs uppercase tracking-wider text-zinc-400">All meetings</h2>
        <ul className="mt-3 space-y-2">
          {meetings.length === 0 ? (
            <li className="text-sm text-zinc-500">No meetings yet.</li>
          ) : (
            meetings.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-zinc-200">{m.title}</p>
                  <p className="text-xs text-zinc-500">
                    {m.status} · {m.category.replace(/_/g, " ")} ·{" "}
                    {new Date(m.scheduled_start).toLocaleString()} · Host{" "}
                    {hostMap.get(m.host_id) ?? "—"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/meeting/${m.id}`}
                    className="rounded-full border border-white/[0.1] px-3 py-1 font-mono text-[10px] uppercase text-zinc-400"
                  >
                    Open room
                  </Link>
                  {m.status === "live" || m.status === "scheduled" ? (
                    <button
                      type="button"
                      onClick={() => void copyGuestInvite(m.id)}
                      className="rounded-full border border-[var(--desk-accent-border)] px-3 py-1 font-mono text-[10px] uppercase text-[var(--desk-accent-text)]"
                    >
                      Guest link
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void loadForEdit(m.id)}
                    className="rounded-full border border-white/[0.1] px-3 py-1 font-mono text-[10px] uppercase text-zinc-300"
                  >
                    Edit
                  </button>
                  {m.status !== "cancelled" && m.status !== "completed" ? (
                    <button
                      type="button"
                      onClick={() => void cancelMeeting(m.id)}
                      className="rounded-full border border-amber-500/30 px-3 py-1 font-mono text-[10px] uppercase text-amber-300"
                    >
                      Cancel
                    </button>
                  ) : null}
                  {m.status === "draft" || m.status === "cancelled" ? (
                    <button
                      type="button"
                      onClick={() => void deleteMeeting(m.id)}
                      className="rounded-full border border-rose-500/30 px-3 py-1 font-mono text-[10px] uppercase text-rose-300"
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}