"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Video } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatMeetingWhen } from "@/lib/meetings/admission";

const popoverMotion = {
  initial: { opacity: 0, scale: 0.96, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.96, y: -4 },
  transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] as const },
};

const glassBtn =
  "flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.07] bg-white/[0.04] text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-[var(--desk-text,#F4F4F5)]";

const glassPanel =
  "absolute right-0 z-50 mt-2 w-[min(100vw-2rem,22rem)] overflow-hidden rounded-2xl border border-white/[0.08] bg-[var(--desk-bg-elevated)]/95 p-2 shadow-xl backdrop-blur-xl";

type MeetingCard = {
  id: string;
  title: string;
  status: string;
  category: string;
  scheduled_start: string;
  timezone: string;
  host_name: string;
  can_join: boolean;
};

type Summary = {
  live: MeetingCard | null;
  upcoming: MeetingCard[];
};

function useClickOutside(ref: React.RefObject<HTMLElement | null>, onClose: () => void, open: boolean) {
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open, onClose, ref]);
}

function categoryLabel(cat: string) {
  return cat.replace(/_/g, " ");
}

export function MeetingsQuickAccess({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const setOpenBoth = useCallback(
    (v: boolean) => {
      setOpen(v);
      onOpenChange?.(v);
    },
    [onOpenChange],
  );

  useClickOutside(ref, () => setOpenBoth(false), open);

  const load = useCallback(() => {
    setLoading(true);
    setErr(null);
    void fetch("/api/meetings/summary")
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Failed to load");
        return res.json() as Promise<Summary>;
      })
      .then(setSummary)
      .catch((e: Error) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const hasLive = Boolean(summary?.live);
  const upcomingCount = summary?.upcoming.length ?? 0;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className={`${glassBtn} relative`}
        aria-expanded={open}
        aria-label="Meetings"
        onClick={() => setOpenBoth(!open)}
      >
        <Video className="h-4 w-4" strokeWidth={1.75} />
        {hasLive ? (
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
        ) : upcomingCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--desk-accent-muted)] px-1 font-mono text-[9px] text-[var(--desk-accent-text)]">
            {upcomingCount > 9 ? "9+" : upcomingCount}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div className={glassPanel} {...popoverMotion} role="dialog" aria-label="Meetings">
            <p className="px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              African Mafia Meetings
            </p>

            {loading ? (
              <p className="px-2 py-4 text-sm text-zinc-500">Loading…</p>
            ) : err ? (
              <p className="px-2 py-4 text-sm text-rose-400">{err}</p>
            ) : (
              <div className="max-h-[min(70vh,24rem)] space-y-3 overflow-y-auto px-1 pb-1">
                {summary?.live ? (
                  <section className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
                    <p className="font-mono text-[9px] uppercase tracking-wider text-emerald-400">Live now</p>
                    <p className="mt-1 text-sm font-medium text-zinc-100">{summary.live.title}</p>
                    <p className="mt-1 text-xs text-zinc-500">Host · {summary.live.host_name}</p>
                    <Link
                      href={`/meeting/${summary.live.id}`}
                      onClick={() => setOpenBoth(false)}
                      className="mt-3 inline-flex rounded-full border border-emerald-400/40 px-3 py-1.5 font-mono text-[10px] uppercase text-emerald-300"
                    >
                      Join
                    </Link>
                  </section>
                ) : null}

                <section>
                  <p className="px-1 font-mono text-[9px] uppercase tracking-wider text-zinc-600">
                    Upcoming
                  </p>
                  {summary && summary.upcoming.length === 0 && !summary.live ? (
                    <p className="px-1 py-3 text-sm text-zinc-500">No meetings scheduled.</p>
                  ) : (
                    <ul className="mt-1 space-y-1">
                      {summary?.upcoming.map((m) => (
                        <li
                          key={m.id}
                          className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
                        >
                          <p className="text-sm font-medium text-zinc-200">{m.title}</p>
                          <p className="mt-1 font-mono text-[10px] text-zinc-500">
                            {formatMeetingWhen(m.scheduled_start, m.timezone)}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-600">
                            {categoryLabel(m.category)} · {m.host_name}
                          </p>
                          {m.can_join ? (
                            <Link
                              href={`/meeting/${m.id}`}
                              onClick={() => setOpenBoth(false)}
                              className="mt-2 inline-flex rounded-full border border-[var(--desk-accent-border)] px-3 py-1 font-mono text-[10px] uppercase text-[var(--desk-accent-text)]"
                            >
                              Join
                            </Link>
                          ) : (
                            <p className="mt-2 font-mono text-[9px] uppercase text-zinc-600">
                              Admission opens before start
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}