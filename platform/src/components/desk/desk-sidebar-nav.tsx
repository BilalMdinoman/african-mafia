"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { DESK_NAV, navActive } from "./desk-nav";

export function DeskSidebarNav({
  pathname,
  onNavigate,
  layoutId = "sidebarActive",
}: {
  pathname: string;
  onNavigate?: () => void;
  layoutId?: string;
}) {
  return (
    <nav className="flex flex-col gap-0.5 p-2" aria-label="Desk sections">
      {DESK_NAV.map((item) => {
        const active = navActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className="relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-zinc-500 transition-colors hover:text-zinc-300"
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-xl border border-white/[0.08] bg-white/[0.06] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                transition={{ type: "spring", stiffness: 400, damping: 34 }}
              />
            ) : null}
            {active ? (
              <span className="relative z-[2] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
            ) : (
              <span className="relative z-[2] h-1.5 w-1.5 shrink-0" />
            )}
            <Icon className={`relative z-[2] h-4 w-4 shrink-0 ${active ? "text-[#F4F4F5]" : ""}`} strokeWidth={1.75} />
            <span className={`relative z-[2] flex-1 font-medium tracking-tight ${active ? "text-[#F4F4F5]" : ""}`}>
              {item.title}
            </span>
            <span className="relative z-[2] font-mono text-[11px] tabular-nums text-zinc-600">
              {item.index}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DeskNetworkWidget() {
  return (
    <div className="mx-3 mb-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-40" />
          <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400" />
        </span>
        <span className="truncate">SOLANA MAINNET · 42MS</span>
      </div>
    </div>
  );
}