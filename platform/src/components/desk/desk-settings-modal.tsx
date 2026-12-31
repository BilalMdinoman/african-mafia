"use client";

import { DESK_THEME_PRESETS } from "@/lib/desk-theme";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useEffect } from "react";
import { useDeskTheme } from "./desk-theme-provider";

export function DeskSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { themeId, setThemeId } = useDeskTheme();

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <motion.button
            type="button"
            aria-label="Close settings"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="desk-settings-title"
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.1] bg-[var(--desk-bg-elevated)]/95 shadow-2xl backdrop-blur-xl"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <h2
                  id="desk-settings-title"
                  className="text-base font-semibold text-[var(--desk-text,#F4F4F5)]"
                >
                  Desk settings
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">Theme applies across the private desk.</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-400 hover:text-[var(--desk-text,#F4F4F5)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Desk theme & accent
              </p>
              <ul className="space-y-2">
                {DESK_THEME_PRESETS.map((preset) => {
                  const active = themeId === preset.id;
                  return (
                    <li key={preset.id}>
                      <button
                        type="button"
                        onClick={() => setThemeId(preset.id)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${
                          active
                            ? "border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)]"
                            : "border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.04]"
                        }`}
                      >
                        <span
                          className="h-9 w-9 shrink-0 rounded-full ring-2 ring-white/10"
                          style={{
                            background: `linear-gradient(135deg, ${preset.vars["--desk-bg"]}, ${preset.vars["--desk-accent"]})`,
                          }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-[var(--desk-text,#F4F4F5)]">
                            {preset.label}
                          </span>
                          <span className="block text-xs text-zinc-500">{preset.description}</span>
                        </span>
                        {active ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--desk-accent)]" />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}