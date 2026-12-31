export type ColorMode = "dark" | "light" | "system";

export const COLOR_MODE_STORAGE_KEY = "am-color-mode";

export function resolveColorMode(mode: ColorMode): "dark" | "light" {
  if (mode === "system" && typeof window !== "undefined") {
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  return mode === "light" ? "light" : "dark";
}

export function applyColorMode(mode: ColorMode) {
  if (typeof document === "undefined") return;
  const resolved = resolveColorMode(mode);
  document.documentElement.dataset.deskMode = resolved;
}

export function loadStoredColorMode(): ColorMode {
  if (typeof window === "undefined") return "dark";
  const raw = localStorage.getItem(COLOR_MODE_STORAGE_KEY);
  if (raw === "dark" || raw === "light" || raw === "system") return raw;
  return "dark";
}

export function saveColorMode(mode: ColorMode) {
  localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  applyColorMode(mode);
}