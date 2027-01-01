"use client";

import type { OhlcBar, WireRecentTrade, WireToken } from "@/lib/wire/types";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Copy, ExternalLink, X } from "lucide-react";
import { useEffect, useState } from "react";
import { CandlestickChart } from "./candlestick-chart";
import { RecentTradesTable } from "./recent-trades-table";
import { TokenAvatar } from "./token-avatar";
import { changePillClass, gradeSquareClass, stancePillClass } from "./wire-badges";

function truncateMint(mint: string) {
  return `${mint.slice(0, 6)}…${mint.slice(-6)}`;
}

function pctClass(pct: string) {
  return changePillClass(pct);
}

export function TokenDrawer({
  token,
  onClose,
}: {
  token: WireToken | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [ohlc, setOhlc] = useState<Record<"5M" | "15M" | "1H" | "4H" | "1D", OhlcBar[]> | null>(
    null,
  );
  const [chartLive, setChartLive] = useState(false);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);
  const [flagState, setFlagState] = useState<"idle" | "loading" | "done" | "err">("idle");
  const [trades, setTrades] = useState<WireRecentTrade[]>([]);
  const [tradesLoading, setTradesLoading] = useState(false);
  const [panelMeta, setPanelMeta] = useState<{ dex: string; updatedAt: string } | null>(null);
  const [chartTick, setChartTick] = useState(0);

  useEffect(() => {
    document.body.style.overflow = token ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [token]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!token) {
      setOhlc(null);
      setChartError(null);
      setChartLive(false);
      setTrades([]);
      setPanelMeta(null);
      return;
    }
    let cancelled = false;

    const active = token;

    async function loadPanel(initial: boolean) {
      if (initial) {
        setChartLoading(true);
        setTradesLoading(true);
        setChartError(null);
        setOhlc(null);
      }
      const params = new URLSearchParams({ mint: active.mint });
      if (active.pairAddress) params.set("pair", active.pairAddress);
      try {
        const res = await fetch(`/api/market/token-panel?${params.toString()}`);
        const data = (await res.json().catch(() => ({}))) as {
          seriesByTf?: typeof ohlc;
          trades?: WireRecentTrade[];
          live?: boolean;
          dex?: string;
          updatedAt?: string;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.seriesByTf) {
          setChartError(data.error ?? "Live chart unavailable — sign in as cleared member");
          return;
        }
        setOhlc(data.seriesByTf);
        setChartLive(Boolean(data.live));
        setTrades(data.trades ?? []);
        setPanelMeta({
          dex: data.dex ?? active.poolDex,
          updatedAt: data.updatedAt ?? new Date().toISOString(),
        });
        setChartTick((n) => n + 1);
      } catch {
        if (!cancelled) setChartError("Could not load live market panel");
      } finally {
        if (!cancelled) {
          setChartLoading(false);
          setTradesLoading(false);
        }
      }
    }

    void loadPanel(true);
    const tick = window.setInterval(() => void loadPanel(false), 5_000);
    return () => {
      cancelled = true;
      window.clearInterval(tick);
    };
  }, [token?.mint, token?.pairAddress, token?.poolDex]);

  async function copyMint() {
    if (!token) return;
    await navigator.clipboard.writeText(token.mint);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function flagForBagman() {
    if (!token || flagState === "loading") return;
    setFlagState("loading");
    try {
      const res = await fetch("/api/bagman/flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: token.id,
          mint: token.mint,
          symbol: token.symbol,
          note: `Desk flag from Night Wire · ${token.desk} · grade ${token.grade}`,
        }),
      });
      if (!res.ok) throw new Error("fail");
      setFlagState("done");
    } catch {
      setFlagState("err");
    }
  }

  const sellVolPct = token ? 100 - token.buyVolPct : 0;
  const showChart = token && ohlc && Object.values(ohlc).some((bars) => bars.length > 0);

  return (
    <AnimatePresence>
      {token ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
          <motion.button
            type="button"
            aria-label="Close token terminal"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="token-terminal-title"
            className="relative flex max-h-[min(92vh,900px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#090B10] shadow-2xl"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex flex-col gap-3 border-b border-white/[0.06] bg-[#0B0D12]/80 px-4 py-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 gap-3">
                  <TokenAvatar symbol={token.symbol} logoUrl={token.logoUrl} size={44} />
                  <div className="min-w-0">
                    <h2
                      id="token-terminal-title"
                      className="flex flex-wrap items-baseline gap-2 text-lg font-semibold tracking-tight text-[#F4F4F5] sm:text-xl"
                    >
                      {token.symbol}
                      <span className="text-sm font-normal text-zinc-500">/ SOL</span>
                    </h2>
                    <p className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-purple-500/25 bg-purple-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-purple-200/90">
                        {token.poolDex}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${gradeSquareClass(token.grade)}`}
                      >
                        Grade {token.grade}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${stancePillClass(token.desk)}`}
                      >
                        Desk: {token.desk}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-[#F4F4F5] sm:inline-flex"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to Wire
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-[#F4F4F5]"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <code className="max-w-full truncate rounded-lg border border-white/[0.06] bg-black/30 px-2.5 py-1.5 font-mono text-[11px] text-zinc-400">
                  {token.mint}
                </code>
                <button
                  type="button"
                  onClick={copyMint}
                  className="flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-[#F4F4F5]"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied" : "Copy CA"}
                </button>
                <a
                  href={`https://dexscreener.com/solana/${token.mint}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-[#F4F4F5]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Dex
                </a>
                <span className="font-mono text-[10px] text-zinc-600 sm:hidden">
                  {truncateMint(token.mint)}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-3">
                <div className="space-y-4 p-4 sm:p-5 lg:col-span-2">
                  {chartLoading ? (
                    <div className="flex h-64 items-center justify-center rounded-xl border border-white/[0.06] bg-[#07080C]/60 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Loading live chart…
                    </div>
                  ) : showChart ? (
                    <div>
                      {chartLive ? (
                        <p className="mb-2 font-mono text-[9px] uppercase tracking-wider text-emerald-400/80">
                          Live DEX candles · DexScreener pool
                          {panelMeta?.dex ? ` (${panelMeta.dex})` : ""}
                          {panelMeta?.updatedAt
                            ? ` · updated ${new Date(panelMeta.updatedAt).toLocaleTimeString()}`
                            : ""}
                        </p>
                      ) : null}
                      <CandlestickChart seriesByTf={ohlc!} liveTick={chartTick} />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 font-mono text-[11px] text-amber-100/90">
                      {chartError ?? "No chart data"} · use Dex link for full tape
                    </div>
                  )}
                  <RecentTradesTable trades={trades} loading={tradesLoading} />
                </div>

                <aside className="space-y-4 border-t border-white/[0.06] p-4 sm:p-5 lg:border-l lg:border-t-0">
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "Price USD", value: token.priceUsd },
                      { label: "Liquidity", value: token.liquidity },
                      { label: "FDV", value: token.fdv },
                      { label: "Market cap", value: token.mcap },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
                      >
                        <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-600">
                          {m.label}
                        </p>
                        <p className="mt-1 font-mono text-sm tabular-nums text-[#F4F4F5]">
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div>
                    <p className="mb-2 font-mono text-[9px] uppercase tracking-wider text-zinc-600">
                      Price change
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          ["5M", token.change5m],
                          ["1H", token.change1h],
                          ["6H", token.change6h],
                          ["24H", token.change],
                        ] as const
                      ).map(([lbl, pct]) => (
                        <div
                          key={lbl}
                          className="rounded-lg border border-white/[0.06] bg-[#07080C]/80 px-1.5 py-2 text-center"
                        >
                          <p className="font-mono text-[9px] text-zinc-600">{lbl}</p>
                          <span
                            className={`mt-0.5 inline-block rounded border px-1 py-0.5 font-mono text-[10px] tabular-nums ${pctClass(pct)}`}
                          >
                            {pct}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-600">
                      24h buy vs sell pressure
                    </p>
                    <p className="mt-1 font-mono text-xs text-zinc-400">
                      {token.buyCount.toLocaleString()} buys · {token.sellCount.toLocaleString()}{" "}
                      sells
                    </p>
                    <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-rose-500/25">
                      <div
                        className="h-full bg-emerald-500/85 transition-all"
                        style={{ width: `${token.buyVolPct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between font-mono text-[9px] text-zinc-600">
                      <span className="text-emerald-400/80">{token.buyVolPct}% buy vol</span>
                      <span className="text-rose-400/80">{sellVolPct}% sell vol</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <p className="mb-2 font-mono text-[9px] uppercase tracking-wider text-zinc-600">
                      Pool security & audit
                    </p>
                    <ul className="space-y-1.5 font-mono text-[11px] text-zinc-400">
                      <li className="flex justify-between gap-2">
                        <span>Mint auth</span>
                        <span className={token.mintAuthDisabled ? "text-emerald-400" : "text-rose-400"}>
                          {token.mintAuthDisabled ? "Disabled ✓" : "Enabled ⚠"}
                        </span>
                      </li>
                      <li className="flex justify-between gap-2">
                        <span>Freeze auth</span>
                        <span
                          className={token.freezeAuthDisabled ? "text-emerald-400" : "text-rose-400"}
                        >
                          {token.freezeAuthDisabled ? "Disabled ✓" : "Enabled ⚠"}
                        </span>
                      </li>
                      <li className="flex justify-between gap-2">
                        <span>LP locked</span>
                        <span className="text-[#F4F4F5]">{token.lpLockedPct}</span>
                      </li>
                      <li className="flex justify-between gap-2">
                        <span>Top 10 holders</span>
                        <span className="text-[#F4F4F5]">{token.top10Pct}</span>
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[0.04] p-3">
                    <p className="font-mono text-[9px] uppercase tracking-wider text-emerald-400/80">
                      AI desk intelligence brief
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-300">{token.aiBrief}</p>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-500">{token.gradeNote}</p>
                    <button
                      type="button"
                      disabled={flagState === "loading" || flagState === "done"}
                      onClick={() => void flagForBagman()}
                      className="mt-4 w-full rounded-xl border border-amber-500/35 bg-amber-500/15 py-2.5 font-mono text-[11px] uppercase tracking-wider text-amber-100 hover:bg-amber-500/22 disabled:opacity-60"
                    >
                      {flagState === "done"
                        ? "Queued for Bagman ✓"
                        : flagState === "err"
                          ? "Could not flag — try again"
                          : flagState === "loading"
                            ? "Sending to Bagman…"
                            : "Flag for Bagman"}
                    </button>
                    <p className="mt-2 font-mono text-[9px] leading-relaxed text-zinc-600">
                      Sends this token to the Bagman review queue so the desk can size a trade or pass.
                    </p>
                  </div>
                </aside>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}