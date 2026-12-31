export type DeskThemeId = "mafia-gold" | "desk-emerald" | "midnight-cobalt" | "stealth-monochrome";

export const DESK_THEME_STORAGE_KEY = "am-desk-theme";

export type DeskThemePreset = {
  id: DeskThemeId;
  label: string;
  description: string;
  vars: Record<string, string>;
};

export const DESK_THEME_PRESETS: DeskThemePreset[] = [
  {
    id: "mafia-gold",
    label: "Mafia Gold",
    description: "Signature black & gold luxury",
    vars: {
      "--desk-bg": "#08080A",
      "--desk-bg-elevated": "#101012",
      "--desk-surface": "#141418",
      "--desk-accent": "#D4AF37",
      "--desk-accent-bright": "#EAB308",
      "--desk-accent-muted": "rgba(212, 175, 55, 0.15)",
      "--desk-accent-border": "rgba(212, 175, 55, 0.35)",
      "--desk-accent-text": "#F5E6B8",
      "--desk-accent-glow": "rgba(234, 179, 8, 0.45)",
    },
  },
  {
    id: "desk-emerald",
    label: "Desk Emerald",
    description: "Current private desk green",
    vars: {
      "--desk-bg": "#090A0F",
      "--desk-bg-elevated": "#11131A",
      "--desk-surface": "#0B0D12",
      "--desk-accent": "#10B981",
      "--desk-accent-bright": "#34D399",
      "--desk-accent-muted": "rgba(16, 185, 129, 0.12)",
      "--desk-accent-border": "rgba(16, 185, 129, 0.35)",
      "--desk-accent-text": "#A7F3D0",
      "--desk-accent-glow": "rgba(16, 185, 129, 0.55)",
    },
  },
  {
    id: "midnight-cobalt",
    label: "Midnight Cobalt",
    description: "Navy-black electric blue",
    vars: {
      "--desk-bg": "#080B14",
      "--desk-bg-elevated": "#0D1220",
      "--desk-surface": "#0A0F1A",
      "--desk-accent": "#3B82F6",
      "--desk-accent-bright": "#60A5FA",
      "--desk-accent-muted": "rgba(59, 130, 246, 0.14)",
      "--desk-accent-border": "rgba(59, 130, 246, 0.38)",
      "--desk-accent-text": "#BFDBFE",
      "--desk-accent-glow": "rgba(59, 130, 246, 0.5)",
    },
  },
  {
    id: "stealth-monochrome",
    label: "Sterling Silver",
    description: "Refined silver on carbon",
    vars: {
      "--desk-bg": "#09090B",
      "--desk-bg-elevated": "#111113",
      "--desk-surface": "#0C0C0E",
      "--desk-accent": "#E4E4E7",
      "--desk-accent-bright": "#FAFAFA",
      "--desk-accent-muted": "rgba(228, 228, 231, 0.1)",
      "--desk-accent-border": "rgba(228, 228, 231, 0.28)",
      "--desk-accent-text": "#F4F4F5",
      "--desk-accent-glow": "rgba(228, 228, 231, 0.35)",
    },
  },
];

export const DEFAULT_DESK_THEME: DeskThemeId = "desk-emerald";

export function applyDeskTheme(id: DeskThemeId) {
  if (typeof document === "undefined") return;
  const preset = DESK_THEME_PRESETS.find((p) => p.id === id) ?? DESK_THEME_PRESETS[1]!;
  document.documentElement.dataset.deskTheme = preset.id;
}

export function loadStoredDeskTheme(): DeskThemeId {
  if (typeof window === "undefined") return DEFAULT_DESK_THEME;
  const raw = localStorage.getItem(DESK_THEME_STORAGE_KEY);
  if (DESK_THEME_PRESETS.some((p) => p.id === raw)) return raw as DeskThemeId;
  return DEFAULT_DESK_THEME;
}

export function saveDeskTheme(id: DeskThemeId) {
  localStorage.setItem(DESK_THEME_STORAGE_KEY, id);
  applyDeskTheme(id);
}