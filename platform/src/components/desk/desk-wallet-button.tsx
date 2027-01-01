"use client";

import { Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const glassBtn =
  "flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.07] bg-white/[0.04] text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-[var(--desk-text,#F4F4F5)]";

/** Opens in-app desk wallet (address registered under Settings → Wallet). */
export function DeskWalletButton() {
  const [hasRegistered, setHasRegistered] = useState(false);

  useEffect(() => {
    void fetch("/api/settings/wallets")
      .then((r) => r.json())
      .then((d: { wallets?: unknown[] }) => {
        setHasRegistered((d.wallets?.length ?? 0) > 0);
      })
      .catch(() => undefined);
  }, []);

  return (
    <Link
      href="/app/wallet"
      className={`${glassBtn} relative ${hasRegistered ? "text-emerald-400/90" : ""}`}
      aria-label="Desk wallet"
      title={hasRegistered ? "Your registered watch address" : "Register a public address in Settings → Wallet"}
    >
      <Wallet className="h-4 w-4" strokeWidth={1.75} />
      {hasRegistered ? (
        <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[var(--desk-bg)]" />
      ) : null}
    </Link>
  );
}