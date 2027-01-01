"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Copy, RefreshCw, Settings2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type RegisteredWallet = {
  id: string;
  label: string;
  pubkey: string;
  is_primary?: boolean;
};

type Overview = {
  pubkey: string;
  label?: string;
  sol: number;
  tokens: {
    mint: string;
    symbol: string;
    uiAmount: number;
    priceUsd: number | null;
    valueUsd: number | null;
  }[];
  transactions?: {
    signature: string;
    blockTime: number | null;
    ok: boolean;
    explorer: string;
  }[];
  fetchedAt: string;
};

const shell =
  "rounded-2xl border border-white/[0.08] bg-[var(--desk-bg-elevated,#0B0D12)]/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] backdrop-blur-md";

export function WalletDashboard({ isFounder }: { isFounder?: boolean }) {
  const [registered, setRegistered] = useState<RegisteredWallet[]>([]);
  const [activePubkey, setActivePubkey] = useState<string | null>(null);
  const [data, setData] = useState<Overview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const loadWallets = useCallback(async () => {
    const res = await fetch("/api/settings/wallets");
    if (!res.ok) return [];
    const json = (await res.json()) as { wallets: RegisteredWallet[] };
    return json.wallets ?? [];
  }, []);

  const loadOverview = useCallback(async (pubkey: string) => {
    setLoading(true);
    setErr(null);
    const res = await fetch(`/api/wallet/overview?pubkey=${encodeURIComponent(pubkey)}`);
    const json = (await res.json().catch(() => ({}))) as Overview & { error?: string };
    setLoading(false);
    if (!res.ok) {
      setErr(json.error ?? "Could not read chain data");
      setData(null);
      return;
    }
    setData(json);
  }, []);

  useEffect(() => {
    void (async () => {
      const wallets = await loadWallets();
      setRegistered(wallets);
      const primary = wallets.find((w) => w.is_primary) ?? wallets[0];
      if (primary) setActivePubkey(primary.pubkey);
      else setLoading(false);
    })();
  }, [loadWallets]);

  useEffect(() => {
    if (!activePubkey) return;
    void loadOverview(activePubkey);
    const t = setInterval(() => void loadOverview(activePubkey), 45_000);
    return () => clearInterval(t);
  }, [activePubkey, loadOverview]);

  async function copyAddress() {
    if (!activePubkey) return;
    await navigator.clipboard.writeText(activePubkey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const activeLabel =
    registered.find((w) => w.pubkey === activePubkey)?.label ?? data?.label ?? "Watch address";

  if (registered.length === 0 && !loading) {
    return (
      <div className={`${shell} p-6`}>
        <p className="text-sm text-zinc-400">
          Link a <strong className="font-medium text-zinc-200">public Solana address</strong> under
          Settings → Wallet. This desk only reads balances and activity — no browser extension required on
          the wallet page.
        </p>
        <Link
          href="/app/settings/wallet"
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)] px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--desk-accent-text)]"
        >
          <Settings2 className="h-3.5 w-3.5" />
          Register watch address
        </Link>
      </div>
    );
  }

  const portfolioUsd =
    data?.tokens.reduce((sum, t) => sum + (t.valueUsd ?? 0), 0) ?? 0;

  return (
    <div className="space-y-4">
      {isFounder ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2">
          <p className="font-mono text-[10px] uppercase tracking-wider text-amber-200/90">Founder desk</p>
          <Link
            href="/app/admin"
            className="font-mono text-[10px] uppercase text-amber-100/80 underline-offset-2 hover:underline"
          >
            Admin control →
          </Link>
        </div>
      ) : null}

      {registered.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {registered.map((w) => {
            const on = w.pubkey === activePubkey;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setActivePubkey(w.pubkey)}
                className={`rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase transition-colors ${
                  on
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                    : "border-white/[0.08] text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {w.label}
                {w.is_primary ? " · primary" : ""}
              </button>
            );
          })}
        </div>
      ) : null}

      <motion.div layout className={`${shell} overflow-hidden p-5`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">{activeLabel}</p>
            <p className="mt-2 font-mono text-4xl tabular-nums tracking-tight text-zinc-50">
              {loading && !data ? "—" : `${(data?.sol ?? 0).toFixed(4)} SOL`}
            </p>
            {portfolioUsd > 0 ? (
              <p className="mt-1 font-mono text-xs text-zinc-500">
                SPL ≈ ${portfolioUsd.toFixed(2)} USD
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => activePubkey && void loadOverview(activePubkey)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] text-zinc-500 hover:text-zinc-200"
            aria-label="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <motion.button
          type="button"
          onClick={() => void copyAddress()}
          className="mt-4 flex w-full items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-left"
        >
          <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-zinc-400">
            {activePubkey}
          </code>
          <Copy className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
          {copied ? (
            <span className="font-mono text-[9px] uppercase text-emerald-400">Copied</span>
          ) : null}
        </motion.button>

        <p className="mt-3 font-mono text-[9px] text-zinc-600">
          Live read from your registered watch address · updated{" "}
          {data?.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString() : "—"}
        </p>
        <Link
          href="/app/settings/wallet"
          className="mt-2 inline-block font-mono text-[10px] uppercase text-zinc-500 hover:text-zinc-300"
        >
          Change address in settings
        </Link>
      </motion.div>

      {err ? (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
          {err}
        </p>
      ) : null}

      {data ? (
        <>
          <div className={`${shell} p-4`}>
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Token holdings</p>
            <ul className="mt-3 space-y-2">
              {data.tokens.length === 0 ? (
                <li className="text-sm text-zinc-500">No SPL balances on this address.</li>
              ) : (
                data.tokens.map((t) => (
                  <li
                    key={t.mint}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm text-zinc-100">{t.symbol}</p>
                      <p className="truncate font-mono text-[10px] text-zinc-600">{t.mint}</p>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums text-zinc-300">
                      {t.uiAmount.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                      {t.valueUsd != null ? (
                        <p className="text-[10px] text-zinc-500">≈ ${t.valueUsd.toFixed(2)}</p>
                      ) : null}
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className={`${shell} p-4`}>
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">On-chain activity</p>
            <ul className="mt-3 space-y-2">
              {(data.transactions ?? []).length === 0 ? (
                <li className="text-sm text-zinc-500">No recent signatures returned by RPC.</li>
              ) : (
                (data.transactions ?? []).map((tx) => (
                  <li key={tx.signature}>
                    <a
                      href={tx.explorer}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] px-3 py-2.5 transition-colors hover:bg-white/[0.04]"
                    >
                      <span className="truncate font-mono text-[11px] text-zinc-300">
                        {tx.signature.slice(0, 10)}…{tx.signature.slice(-8)}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-zinc-500">
                        {tx.blockTime
                          ? new Date(tx.blockTime * 1000).toLocaleString()
                          : "Pending"}
                        {!tx.ok ? " · failed" : ""}
                        <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                    </a>
                  </li>
                ))
              )}
            </ul>
            <p className="mt-3 text-xs text-zinc-600">
              Explorer opens in a new tab for signature detail only — connection stays on the African Mafia
              desk.
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
}