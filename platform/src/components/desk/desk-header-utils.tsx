"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bell, Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MeetingsQuickAccess } from "@/components/meetings/meetings-quick-access";
import { OperatorAvatar } from "@/components/desk/operator-avatar";
import { operatorHeaderTitle, type DeskOperator } from "@/lib/desk-operator";
import { DEMO_NOTICES } from "./desk-nav";
import { DeskSettingsModal } from "./desk-settings-modal";

const popoverMotion = {
  initial: { opacity: 0, scale: 0.96, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.96, y: -4 },
  transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] as const },
};

const glassBtn =
  "flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.07] bg-white/[0.04] text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-[var(--desk-text,#F4F4F5)]";

const glassPanel =
  "absolute right-0 z-50 mt-2 w-[min(100vw-2rem,20rem)] overflow-hidden rounded-2xl border border-white/[0.08] bg-[var(--desk-bg-elevated)]/95 p-2 shadow-xl backdrop-blur-xl";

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

export function DeskHeaderUtils({ operator }: { operator: DeskOperator }) {
  const [noticesOpen, setNoticesOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const noticesRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useClickOutside(noticesRef, () => setNoticesOpen(false), noticesOpen);
  useClickOutside(profileRef, () => setProfileOpen(false), profileOpen);

  const headerTitle = operatorHeaderTitle(operator);

  return (
  <>
    <div className="flex shrink-0 items-center gap-2">
      <span
        className="hidden items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] lg:inline-flex"
        style={{
          borderColor: "var(--desk-accent-border)",
          backgroundColor: "var(--desk-accent-muted)",
          color: "var(--desk-accent-text)",
          boxShadow: "0 0 24px -8px var(--desk-accent-glow)",
        }}
      >
        <span className="relative flex h-1.5 w-1.5">
          <span
            className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-50"
            style={{ backgroundColor: "var(--desk-accent)" }}
          />
          <span
            className="relative inline-flex h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: "var(--desk-accent)" }}
          />
        </span>
        <span className="hidden xl:inline">PRIVATE DESK · CLEARED MEMBERS ONLY</span>
        <span className="xl:hidden">PRIVATE DESK</span>
      </span>

      <div className="relative" ref={noticesRef}>
        <button
          type="button"
          className={`${glassBtn} relative`}
          aria-expanded={noticesOpen}
          aria-label="Operational notices"
          onClick={() => {
            setNoticesOpen((o) => !o);
            setProfileOpen(false);
          }}
        >
          <Bell className="h-4 w-4" strokeWidth={1.75} />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
        </button>
        <AnimatePresence>
          {noticesOpen ? (
            <motion.div className={glassPanel} {...popoverMotion} role="dialog" aria-label="Notices">
              <p className="px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Notices
              </p>
              <ul className="space-y-1">
                {DEMO_NOTICES.map((n) => (
                  <li key={n.id} className="rounded-xl px-2 py-2 text-sm hover:bg-white/[0.04]">
                    <div className="flex justify-between font-mono text-[10px] text-zinc-500">
                      <span>{n.title}</span>
                      <span className="tabular-nums">{n.time}</span>
                    </div>
                    <p className="mt-0.5 text-zinc-300">{n.body}</p>
                  </li>
                ))}
              </ul>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <MeetingsQuickAccess
        onOpenChange={(o) => {
          if (o) {
            setNoticesOpen(false);
            setProfileOpen(false);
          }
        }}
      />

      <div className="relative" ref={profileRef}>
        <button
          type="button"
          className="relative"
          aria-expanded={profileOpen}
          aria-label="Operator menu"
          onClick={() => {
            setProfileOpen((o) => !o);
            setNoticesOpen(false);
          }}
        >
          <OperatorAvatar operator={operator} size={36} ring />
          <span
            className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 rounded-full border-2 bg-emerald-400"
            style={{ borderColor: "var(--desk-bg)" }}
          />
        </button>
        <AnimatePresence>
          {profileOpen ? (
            <motion.div className={`${glassPanel} w-56`} {...popoverMotion} role="menu">
              <div className="border-b border-white/[0.06] px-3 py-2">
                <p className="text-sm font-medium text-[var(--desk-text,#F4F4F5)]">{headerTitle}</p>
                {operator.email ? (
                  <p className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">{operator.email}</p>
                ) : null}
              </div>
              <div className="space-y-1 p-2">
                <Link
                  href="/app/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-2 rounded-xl border border-white/[0.06] px-3 py-2 text-sm text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-[var(--desk-text,#F4F4F5)]"
                >
                  <Settings className="h-4 w-4" strokeWidth={1.75} />
                  Settings
                </Link>
                <form action="/auth/signout" method="post">
                  <button
                    type="submit"
                    className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-[var(--desk-text,#F4F4F5)]"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>

    <DeskSettingsModal open={settingsModalOpen} onClose={() => setSettingsModalOpen(false)} />
  </>
  );
}