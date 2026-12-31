"use client";

import {
  applyDeskTheme,
  DEFAULT_DESK_THEME,
  loadStoredDeskTheme,
  saveDeskTheme,
  type DeskThemeId,
} from "@/lib/desk-theme";
import { createContext, useContext, useEffect, useState } from "react";

type DeskThemeContextValue = {
  themeId: DeskThemeId;
  setThemeId: (id: DeskThemeId) => void;
  ready: boolean;
};

const DeskThemeContext = createContext<DeskThemeContextValue | null>(null);

export function DeskThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<DeskThemeId>(DEFAULT_DESK_THEME);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = loadStoredDeskTheme();
    setThemeIdState(id);
    applyDeskTheme(id);
    setReady(true);
  }, []);

  function setThemeId(id: DeskThemeId) {
    setThemeIdState(id);
    saveDeskTheme(id);
  }

  return (
    <DeskThemeContext.Provider value={{ themeId, setThemeId, ready }}>
      {children}
    </DeskThemeContext.Provider>
  );
}

export function useDeskTheme() {
  const ctx = useContext(DeskThemeContext);
  if (!ctx) {
    throw new Error("useDeskTheme must be used within DeskThemeProvider");
  }
  return ctx;
}