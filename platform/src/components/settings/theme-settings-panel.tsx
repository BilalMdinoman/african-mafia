"use client";

import { useDeskTheme } from "@/components/desk/desk-theme-provider";
import { DESK_THEME_PRESETS } from "@/lib/desk-theme";
import { type ColorMode, useColorMode } from "@/components/desk/color-mode-provider";
import { Check } from "lucide-react";

export function ThemeSettingsPanel() {
  const { themeId, setThemeId } = useDeskTheme();
  const { colorMode, setColorMode } = useColorMode();

  return (
    <div className="space-y-6">
      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Accent theme</p>
      <ul className="space-y-2">
        {DESK_THEME_PRESETS.map((preset) => {
          const active = themeId === preset.id;
          return (
            <li key={preset.id}>
              <button
                type="button"
                onClick={() => setThemeId(preset.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left ${
                  active
                    ? "border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)]"
                    : "border-white/[0.08] hover:bg-white/[0.03]"
                }`}
              >
                <span
                  className="h-9 w-9 rounded-full ring-2 ring-white/10"
                  style={{
                    background: `linear-gradient(135deg, ${preset.vars["--desk-bg"]}, ${preset.vars["--desk-accent"]})`,
                  }}
                />
                <span className="flex-1">
                  <span className="block text-sm font-medium text-zinc-100">{preset.label}</span>
                  <span className="block text-xs text-zinc-500">{preset.description}</span>
                </span>
                {active ? <Check className="h-4 w-4 text-[var(--desk-accent)]" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Display mode</p>
        <div className="mt-3 inline-flex rounded-full border border-white/[0.08] p-1">
          {(["dark", "light", "system"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setColorMode(m)}
              className={`rounded-full px-4 py-2 font-mono text-[10px] uppercase ${
                colorMode === m ? "bg-white/[0.08] text-zinc-100" : "text-zinc-500"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-zinc-600">
          Profit, loss and warning colours remain semantic in every mode.
        </p>
      </div>
    </div>
  );
}