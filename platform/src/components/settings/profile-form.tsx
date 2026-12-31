"use client";

import type { ProfileRow } from "@/lib/auth/roles";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function ProfileForm({
  email,
  profile,
  initialAvatarUrl,
}: {
  email: string;
  profile: ProfileRow | null;
  initialAvatarUrl?: string | null;
}) {
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl ?? null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const initials = (displayName || email).slice(0, 2).toUpperCase();

  async function onAvatarSelected(file: File | null) {
    if (!file) return;
    setMsg(null);
    setAvatarBusy(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/settings/profile/avatar", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        avatarUrl?: string;
      };
      if (!res.ok) {
        setMsg(data.error ?? "Could not upload photo.");
        return;
      }
      if (data.avatarUrl) setAvatarUrl(data.avatarUrl);
      setMsg("Photo updated.");
      router.refresh();
    } finally {
      setAvatarBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removeAvatar() {
    setMsg(null);
    setAvatarBusy(true);
    try {
      const res = await fetch("/api/settings/profile/avatar", { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMsg(data.error ?? "Could not remove photo.");
        return;
      }
      setAvatarUrl(null);
      setMsg("Photo removed.");
      router.refresh();
    } finally {
      setAvatarBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/settings/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName, username }),
    });
    if (res.ok) setMsg("Saved.");
    else setMsg((await res.json().catch(() => ({}))).error ?? "Could not save.");
  }

  return (
    <form onSubmit={(e) => void save(e)} className="space-y-5">
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-white/[0.1] bg-white/[0.04]">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center font-mono text-lg text-zinc-400">
              {initials}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Profile photo
          </label>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            disabled={avatarBusy}
            className="mt-1 max-w-full text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border file:border-white/[0.1] file:bg-white/[0.05] file:px-3 file:py-1.5 file:text-[10px] file:font-mono file:uppercase file:text-zinc-300"
            onChange={(e) => void onAvatarSelected(e.target.files?.[0] ?? null)}
          />
          <p className="mt-1 text-[10px] text-zinc-600">JPEG, PNG, WebP or GIF · max 5 MB</p>
          {avatarUrl ? (
            <button
              type="button"
              disabled={avatarBusy}
              onClick={() => void removeAvatar()}
              className="mt-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline disabled:opacity-50"
            >
              Remove photo
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="font-mono text-[10px] uppercase text-zinc-500">Display name</label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm text-zinc-200"
          />
        </div>
        <div>
          <label className="font-mono text-[10px] uppercase text-zinc-500">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm text-zinc-200"
          />
        </div>
      </div>

      <dl className="grid gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 font-mono text-[11px] text-zinc-500 sm:grid-cols-2">
        <div>
          <dt>Membership ID</dt>
          <dd className="mt-1 text-zinc-300">{profile?.membership_number ?? "—"}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd className="mt-1 uppercase text-zinc-300">{profile?.role ?? "—"}</dd>
        </div>
        <div>
          <dt>Standing</dt>
          <dd className="mt-1 uppercase text-zinc-300">{profile?.standing ?? "—"}</dd>
        </div>
        <div>
          <dt>Member since</dt>
          <dd className="mt-1 text-zinc-300">
            {profile?.membership_started_at
              ? new Date(profile.membership_started_at).toLocaleDateString()
              : "—"}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt>Email</dt>
          <dd className="mt-1 text-zinc-300">{email}</dd>
        </div>
      </dl>

      <button
        type="submit"
        className="rounded-full border border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)] px-5 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--desk-accent-text)]"
      >
        Save profile
      </button>
      {msg ? <p className="text-sm text-zinc-400">{msg}</p> : null}
    </form>
  );
}