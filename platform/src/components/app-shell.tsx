"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { currentDeskTitle } from "@/components/desk/desk-nav";
import { DeskOperatorProvider } from "@/components/desk/desk-operator-context";
import { DeskHeaderUtils } from "@/components/desk/desk-header-utils";
import type { DeskOperator } from "@/lib/desk-operator";
import { DeskNetworkWidget, DeskSidebarNav } from "@/components/desk/desk-sidebar-nav";
import { ColorModeProvider } from "@/components/desk/color-mode-provider";
import { DeskThemeProvider } from "@/components/desk/desk-theme-provider";

export { DESK_NAV } from "@/components/desk/desk-nav";

export function AppShell({
  children,
  operator,
}: {
  children: React.ReactNode;
  operator: DeskOperator;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const shellRef = useRef<HTMLDivElement>(null);
  const deskLabel = currentDeskTitle(pathname);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, []);

  return (
    <DeskThemeProvider>
    <ColorModeProvider>
    <DeskOperatorProvider operator={operator}>
    <div ref={shellRef} className="flex min-h-screen bg-[var(--desk-bg)] text-[var(--desk-text,#F4F4F5)]">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.06] bg-[var(--desk-bg)] md:flex">
        <div className="border-b border-white/[0.06] px-5 py-5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
            African Mafia
          </p>
          <p className="mt-1 text-sm font-medium tracking-tight text-[#F4F4F5]">Private Desk</p>
        </div>
        <div className="flex flex-1 flex-col py-2">
          <DeskSidebarNav pathname={pathname} />
        </div>
        <DeskNetworkWidget />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[var(--desk-bg)]/80 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2 px-4 py-3 md:gap-3 md:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] md:hidden"
                aria-expanded={menuOpen}
                aria-controls={menuId}
                aria-label={menuOpen ? "Close navigation" : "Open navigation"}
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span className={`desk-menu-icon ${menuOpen ? "is-open" : ""}`} aria-hidden>
                  <span />
                  <span />
                  <span />
                </span>
              </button>
              <div className="min-w-0 md:border-none md:pl-0">
                <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  African Mafia
                </p>
                <p className="truncate text-sm font-medium tracking-tight text-[#F4F4F5] md:text-base">
                  {deskLabel}
                </p>
              </div>
            </div>
            <DeskHeaderUtils operator={operator} />
          </div>

          {menuOpen ? (
            <nav
              id={menuId}
              className="desk-mobile-nav border-t border-white/[0.06] bg-[var(--desk-bg)] px-2 py-3 md:hidden"
              aria-label="Desk sections"
            >
              <DeskSidebarNav
                pathname={pathname}
                onNavigate={() => setMenuOpen(false)}
                layoutId="sidebarActiveMobile"
              />
              <div className="mt-2 px-1">
                <DeskNetworkWidget />
              </div>
            </nav>
          ) : null}
        </header>
        <main className="flex-1 bg-[var(--desk-bg)] px-4 pb-8 pt-6 md:px-8">{children}</main>
      </div>
    </div>
    </DeskOperatorProvider>
    </ColorModeProvider>
    </DeskThemeProvider>
  );
}