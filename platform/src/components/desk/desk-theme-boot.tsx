import { DESK_THEME_STORAGE_KEY, DEFAULT_DESK_THEME } from "@/lib/desk-theme";

const bootScript = `try{var k=${JSON.stringify(DESK_THEME_STORAGE_KEY)};var d=${JSON.stringify(DEFAULT_DESK_THEME)};var v=localStorage.getItem(k);var ok=["mafia-gold","desk-emerald","midnight-cobalt","stealth-monochrome"].indexOf(v)>-1;document.documentElement.dataset.deskTheme=ok?v:d;}catch(e){}`;

/** Applies stored theme before paint to avoid accent flash. */
export function DeskThemeBootScript() {
  return <script dangerouslySetInnerHTML={{ __html: bootScript }} />;
}