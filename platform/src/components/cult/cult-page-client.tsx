"use client";

import dynamic from "next/dynamic";

function CultLoadingShell() {
  return (
    <div className="flex h-[calc(var(--am-vvh,100dvh)-5.5rem)] min-h-[320px] items-center justify-center rounded-2xl border border-white/[0.07] bg-[var(--desk-bg-elevated)]/80">
      <p className="font-mono text-xs uppercase tracking-wider text-zinc-600">Loading comms…</p>
    </div>
  );
}

/** Client-only bundle — avoids corrupt/missing server chunks on /app/cult in dev. */
const CultObsidianView = dynamic(
  () => import("./obsidian-view").then((mod) => mod.CultObsidianView),
  { ssr: false, loading: () => <CultLoadingShell /> },
);

export function CultPageClient() {
  return <CultObsidianView />;
}