"use client";

import {
  applyColorMode,
  loadStoredColorMode,
  saveColorMode,
  type ColorMode,
} from "@/lib/color-mode";
import { createContext, useContext, useEffect, useState } from "react";

type Ctx = { colorMode: ColorMode; setColorMode: (m: ColorMode) => void };

const ColorModeContext = createContext<Ctx | null>(null);

export type { ColorMode };

export function ColorModeProvider({ children }: { children: React.ReactNode }) {
  const [colorMode, setColorModeState] = useState<ColorMode>("dark");

  useEffect(() => {
    const m = loadStoredColorMode();
    setColorModeState(m);
    applyColorMode(m);
    if (m !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyColorMode("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  function setColorMode(m: ColorMode) {
    setColorModeState(m);
    saveColorMode(m);
  }

  return (
    <ColorModeContext.Provider value={{ colorMode, setColorMode }}>
      {children}
    </ColorModeContext.Provider>
  );
}

export function useColorMode() {
  const ctx = useContext(ColorModeContext);
  if (!ctx) throw new Error("useColorMode requires ColorModeProvider");
  return ctx;
}