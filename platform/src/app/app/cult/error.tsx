"use client";

import { useEffect } from "react";

export default function CultError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Cult]", error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center gap-4 rounded-2xl border border-white/[0.08] bg-[#11131A]/80 px-6 py-12 text-center">
      <p className="font-mono text-xs uppercase tracking-wider text-rose-400/90">Comms desk error</p>
      <p className="text-sm text-zinc-400">
        Cult failed to load. Run{" "}
        <code className="text-zinc-300">npm run dev:clean</code> in{" "}
        <code className="text-zinc-300">platform/</code> (clears .next). If errors persist, free disk
        space on drive C — a full disk breaks Next.js.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-xl border border-white/[0.1] bg-white/[0.05] px-4 py-2 font-mono text-xs uppercase tracking-wider text-[#F4F4F5] hover:bg-white/[0.08]"
      >
        Retry
      </button>
    </div>
  );
}