"use client";

import { useEffect, useState } from "react";

const SPLASH_KEY = "am-pwa-splash-seen";

function isStandaloneDisplay() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function PwaShell() {
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);

    const standalone = isStandaloneDisplay();
    const seen = sessionStorage.getItem(SPLASH_KEY);
    if (standalone && !seen) {
      setShowSplash(true);
      sessionStorage.setItem(SPLASH_KEY, "1");
      const t = window.setTimeout(() => setShowSplash(false), 2200);
      return () => window.clearTimeout(t);
    }
  }, []);

  if (!showSplash) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black"
      role="presentation"
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/pwa/splash-portrait.jpg"
        alt=""
        className="h-full w-full max-h-[100dvh] max-w-[100vw] object-contain"
      />
    </div>
  );
}