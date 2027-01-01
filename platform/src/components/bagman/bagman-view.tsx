"use client";

import { TokenAvatar } from "@/components/night-wire/token-avatar";
import { filterLedgerScope } from "@/lib/bagman/ledger-scope";
import { formatMoney, formatPriceUsd } from "@/lib/bagman/fx";
import { buildMetrics, cumulativeRealisedSeries } from "@/lib/bagman/metrics";
import type {
  BagmanLedgerPayload,
  BagmanScope,
  ChartPoint,
  ClosedTrade,
  DisplayCurrency,
  FxQuote,
  OpenPosition,
} from "@/lib/bagman/types";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Copy, Search, ShieldCheck } from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";

type DeskFlagRow = {
  id: string;
  mint: string;
  symbol: string | null;
  status: string;
  note: string | null;
  created_at: string;
};

const CURRENCY_KEY = "am-bagman-currency";

const BENTO =
  "rounded-2xl border border-white/[0.07] bg-[#0B0D12]/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-xl";

const KPI_CARD = `${BENTO} p-4`;

type Props = {
  ledger: BagmanLedgerPayload;
  fx: FxQuote;
  savedCurrency: DisplayCurrency | null;
};

function memberInitials(label: string) {
  const parts = label.replace(/operator/gi, "OP").split(/[·\s]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  return label.slice(0, 2).toUpperCase();
}

function MemberPill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] py-0.5 pl-0.5 pr-2.5">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 text-[9px] font-bold text-white">
        {memberInitials(label)}
      </span>
      <span className="font-mono text-[10px] tracking-wide text-zinc-300">{label}</span>
    </span>
  );
}

function statusPill(status: string) {
  switch (status) {
    case "LONG":
      return "border-emerald-400/30 bg-emerald-500/10 text-emerald-300";
    case "OPEN":
      return "border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)] text-[var(--desk-accent-text)]";
    case "PARTIAL":
      return "border-amber-400/30 bg-amber-500/10 text-amber-200";
    default:
      return "border-white/10 bg-white/5 text-zinc-400";
  }
}

function positionStatusPill(status: string) {
  switch (status) {
    case "OPEN":
      return "border-cyan-400/25 bg-cyan-500/10 text-cyan-200";
    case "PARTIAL":
      return "border-amber-400/30 bg-amber-500/10 text-amber-200";
    default:
      return "border-white/10 bg-white/5 text-zinc-400";
  }
}

function OnChainBadge({ verified }: { verified: string }) {
  if (verified !== "ON_CHAIN_VERIFIED") {
    return (
      <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">
        {verified.replace(/_/g, " ")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-emerald-300 shadow-[0_0_12px_-2px_var(--desk-accent-glow)]">
      <ShieldCheck className="h-3 w-3" aria-hidden />
      On chain verified
    </span>
  );
}

function CopyMint({ mint }: { mint: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void navigator.clipboard.writeText(mint).then(() => {
          setOk(true);
          setTimeout(() => setOk(false), 1400);
        });
      }}
      className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-mono text-[10px] text-zinc-400 hover:text-[var(--am-gold)]"
    >
      {mint.slice(0, 8)}…
      {ok ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

function WinRateRing({ pct }: { pct: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <svg width={44} height={44} className="-mr-1 shrink-0" aria-hidden>
      <circle cx={22} cy={22} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={4} />
      <circle
        cx={22}
        cy={22}
        r={r}
        fill="none"
        stroke="var(--desk-accent)"
        strokeWidth={4}
        strokeDasharray={c}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 22 22)"
      />
    </svg>
  );
}

function filterChartRange(series: ChartPoint[], range: string) {
  if (range === "ALL" || series.length === 0) return series;
  const days = range === "7D" ? 7 : range === "30D" ? 30 : 90;
  const cut = Date.now() - days * 86400000;
  return series.filter((p) => new Date(p.at).getTime() >= cut);
}

function CumulativePnlChart({
  series,
  currency,
  fx,
  range,
}: {
  series: ChartPoint[];
  currency: DisplayCurrency;
  fx: FxQuote;
  range: string;
}) {
  const [hover, setHover] = useState<number | null>(null);

  const plot = useMemo(() => filterChartRange(series, range), [series, range]);

  if (plot.length < 2) {
    return (
      <div className="relative flex min-h-[180px] items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-white/[0.02]">
        <p className="px-4 text-center text-sm text-zinc-500">
          No demo curve — verified closes only. Chart appears after wallet sync and logged trades.
        </p>
      </div>
    );
  }

  const values = plot.map((p) => p.cumulativeRealisedUsd);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 0.01);
  const span = max - min || 1;
  const w = 400;
  const h = 140;
  const pad = 8;

  const coords = plot.map((p, i) => {
    const x = pad + (i / (plot.length - 1)) * (w - pad * 2);
    const y = pad + (h - pad * 2) - ((p.cumulativeRealisedUsd - min) / span) * (h - pad * 2);
    return { x, y, p };
  });

  const line = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const area = `${coords[0]!.x},${h - pad} ${line} ${coords[coords.length - 1]!.x},${h - pad}`;
  const zeroY = pad + (h - pad * 2) - ((0 - min) / span) * (h - pad * 2);
  const last = plot[plot.length - 1]!;
  const hi = hover !== null ? coords[hover] : null;

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          Cumulative realised P&amp;L · {currency}
        </p>
        <p className="font-mono text-sm tabular-nums text-[var(--am-gold)]">
          {formatMoney(last.cumulativeRealisedUsd, currency, fx, { signed: true })}
        </p>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-44 w-full touch-none"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="bagmanPnlFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--desk-accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--am-gold)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={pad}
            x2={w - pad}
            y1={pad + f * (h - pad * 2)}
            y2={pad + f * (h - pad * 2)}
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={1}
            strokeDasharray="4 6"
          />
        ))}
        <line x1={pad} x2={w - pad} y1={zeroY} y2={zeroY} stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
        <polygon fill="url(#bagmanPnlFill)" points={area} />
        <polyline fill="none" stroke="var(--am-gold)" strokeWidth={2} points={line} />
        {coords.map((c, i) => (
          <rect
            key={i}
            x={c.x - (w / plot.length) * 0.35}
            y={0}
            width={(w / plot.length) * 0.7}
            height={h}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
        {hi ? (
          <>
            <line x1={hi.x} x2={hi.x} y1={pad} y2={h - pad} stroke="var(--desk-accent)" strokeOpacity={0.35} />
            <circle cx={hi.x} cy={hi.y} r={4} fill="var(--desk-accent-bright)" />
          </>
        ) : null}
      </svg>
      {hi ? (
        <p className="mt-1 font-mono text-[10px] tabular-nums text-zinc-400">
          {new Date(hi.p.at).toLocaleDateString()} ·{" "}
          {formatMoney(hi.p.cumulativeRealisedUsd, currency, fx, { signed: true })}
        </p>
      ) : null}
    </div>
  );
}

function positionUnrealised(position: OpenPosition) {
  return (
    position.markPriceUsd * position.qtyRemaining -
    position.remainingCostBasisUsd -
    position.feesUsd * 0.05
  );
}

function positionRoi(position: OpenPosition) {
  const unrealised = positionUnrealised(position);
  return position.remainingCostBasisUsd > 0 ? (unrealised / position.remainingCostBasisUsd) * 100 : 0;
}

function PositionDetailBody({
  position,
  currency,
  fx,
}: {
  position: OpenPosition;
  currency: DisplayCurrency;
  fx: FxQuote;
}) {
  const unrealised = positionUnrealised(position);
  const roi = positionRoi(position);

  return (
    <div className="grid gap-6 border-t border-white/[0.06] bg-white/[0.02] p-4 md:grid-cols-3 md:p-5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Contract &amp; metadata</p>
        <p className="mt-2 text-sm font-medium text-zinc-100">{position.tokenName}</p>
        <div className="mt-2">
          <CopyMint mint={position.mint} />
        </div>
        <p className="mt-3 font-mono text-[11px] text-zinc-500">
          Wallet {position.walletPubkey.slice(0, 8)}…
        </p>
        <p className="mt-1 font-mono text-[11px] text-zinc-500">
          Opened {new Date(position.openedAt).toLocaleString()}
        </p>
      </div>
      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Capital &amp; P&amp;L</p>
        <ul className="mt-2 space-y-1.5 font-mono text-[11px] tabular-nums text-zinc-400">
          <li>
            Capital{" "}
            <span className="text-zinc-200">{formatMoney(position.costBasisUsd, currency, fx)}</span>
          </li>
          <li>
            Remaining basis{" "}
            <span className="text-zinc-200">
              {formatMoney(position.remainingCostBasisUsd, currency, fx)}
            </span>
          </li>
          <li>
            Realised{" "}
            <span
              className={
                position.realisedPnlUsd >= 0 ? "text-emerald-400" : "text-rose-400"
              }
            >
              {formatMoney(position.realisedPnlUsd, currency, fx, { signed: true })}
            </span>
          </li>
          <li>
            Unrealised (est.){" "}
            <span className={unrealised >= 0 ? "text-emerald-400" : "text-rose-400"}>
              {formatMoney(unrealised, currency, fx, { signed: true })}
            </span>
          </li>
          <li>
            ROI <span className="text-zinc-200">{roi.toFixed(1)}%</span>
          </li>
          <li>
            Fees{" "}
            <span className="text-zinc-200">{formatMoney(position.feesUsd, currency, fx)}</span>
          </li>
        </ul>
      </div>
      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Execution timeline</p>
        <ul className="relative mt-3 space-y-3 border-l border-white/[0.08] pl-4">
          {position.events.map((e) => (
            <li key={e.id} className="relative">
              <span
                className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${
                  e.kind === "BUY" ? "bg-emerald-400" : "bg-rose-400"
                }`}
              />
              <p
                className={`font-mono text-[11px] font-medium ${
                  e.kind === "BUY" ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {e.kind} {e.qty.toLocaleString()}
              </p>
              <p className="font-mono text-[10px] tabular-nums text-zinc-500">
                @ {formatPriceUsd(e.priceUsd, currency, fx)}
              </p>
            </li>
          ))}
        </ul>
        {position.tradeNotes ? (
          <p className="mt-3 text-xs leading-relaxed text-zinc-500">{position.tradeNotes}</p>
        ) : null}
      </div>
    </div>
  );
}

function ClosedDetailBody({
  trade,
  currency,
  fx,
}: {
  trade: ClosedTrade;
  currency: DisplayCurrency;
  fx: FxQuote;
}) {
  return (
    <div className="border-t border-white/[0.06] bg-white/[0.02] p-4 md:p-5">
      <p className="font-mono text-[11px] text-zinc-400">
        {trade.memberLabel} · {trade.qty.toLocaleString()} units · entry{" "}
        {formatPriceUsd(trade.entryPriceUsd, currency, fx)} → exit{" "}
        {formatPriceUsd(trade.exitPriceUsd, currency, fx)}
      </p>
      <motion.div layout className="mt-3 flex flex-wrap items-center gap-2">
        <OnChainBadge verified={trade.verification} />
        <span className="font-mono text-[11px] tabular-nums text-zinc-500">
          Realised {formatMoney(trade.realisedPnlUsd, currency, fx, { signed: true })} · ROI{" "}
          {trade.roiPct.toFixed(1)}%
        </span>
      </motion.div>
      {trade.tradeNotes ? (
        <p className="mt-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs text-zinc-400">
          Desk note: {trade.tradeNotes}
        </p>
      ) : null}
    </div>
  );
}

function openRowPnl(row: OpenPosition) {
  return row.markPriceUsd * row.qtyRemaining - row.remainingCostBasisUsd + row.realisedPnlUsd;
}

function openRowPnlPct(row: OpenPosition) {
  return row.remainingCostBasisUsd > 0 ? (openRowPnl(row) / row.remainingCostBasisUsd) * 100 : 0;
}

export function BagmanView({ ledger, fx: initialFx, savedCurrency }: Props) {
  const [scope, setScope] = useState<BagmanScope>("organisation");
  const [currency, setCurrency] = useState<DisplayCurrency>(() => {
    if (savedCurrency) return savedCurrency;
    if (typeof window !== "undefined") {
      const s = localStorage.getItem(CURRENCY_KEY);
      if (s === "USD" || s === "NGN") return s;
    }
    return "NGN";
  });
  const [fx, setFx] = useState(initialFx);
  const [chartRange, setChartRange] = useState<"7D" | "30D" | "90D" | "ALL">("30D");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [expandedPos, setExpandedPos] = useState<string | null>(null);
  const [expandedClosed, setExpandedClosed] = useState<string | null>(null);
  const [sort, setSort] = useState<"pair" | "pnl">("pair");
  const [deskFlags, setDeskFlags] = useState<DeskFlagRow[]>([]);

  useEffect(() => {
    void fetch("/api/bagman/flags")
      .then((r) => r.json())
      .then((d: { flags?: DeskFlagRow[] }) => setDeskFlags(d.flags ?? []))
      .catch(() => setDeskFlags([]));
  }, []);

  const scoped = useMemo(() => filterLedgerScope(ledger, scope), [ledger, scope]);
  const metrics = useMemo(
    () => buildMetrics(scoped.positions, scoped.closed, ledger.deskRisk),
    [scoped, ledger.deskRisk],
  );
  const chartSeries = useMemo(
    () => cumulativeRealisedSeries(scoped.closed, scoped.positions),
    [scoped],
  );

  const openRows = useMemo(() => {
    let rows = [...scoped.positions];
    const q = ledgerSearch.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (r) =>
          r.pair.toLowerCase().includes(q) ||
          r.memberLabel.toLowerCase().includes(q) ||
          r.ticker.toLowerCase().includes(q),
      );
    }
    rows.sort((a, b) => {
      if (sort === "pnl") return openRowPnl(b) - openRowPnl(a);
      return a.pair.localeCompare(b.pair);
    });
    return rows;
  }, [scoped.positions, ledgerSearch, sort]);

  const closedRows = useMemo(
    () =>
      [...scoped.closed].sort(
        (a, b) => new Date(b.closedAt).getTime() - new Date(a.closedAt).getTime(),
      ),
    [scoped.closed],
  );

  function setCurrencyPersist(c: DisplayCurrency) {
    setCurrency(c);
    localStorage.setItem(CURRENCY_KEY, c);
  }

  async function refreshFx() {
    try {
      const res = await fetch("/api/fx");
      const data = (await res.json()) as FxQuote;
      setFx(data);
    } catch {
      /* keep last */
    }
  }

  const unrealisedDisplay =
    metrics.unrealisedPnlUsd === null
      ? "—"
      : formatMoney(metrics.unrealisedPnlUsd, currency, fx, { signed: true });

  const winRateDisplay =
    metrics.winRatePct === null ? "—" : `${metrics.winRatePct.toFixed(1)}%`;

  const fxLabel = fx.unavailable ? "FX: offline" : "FX: LIVE";

  const riskLabel = metrics.deskRisk.status.replace(/_/g, " ");
  const riskGlow =
    metrics.deskRisk.status === "CLEAR"
      ? "shadow-[0_0_16px_-4px_var(--desk-accent-glow)] border-[var(--desk-accent-border)] text-[var(--desk-accent-text)]"
      : "shadow-[0_0_16px_-6px_rgba(245,158,11,0.45)] border-amber-400/35 text-amber-200";

  return (
    <motion.div layout className="mx-auto w-full max-w-[1600px] space-y-6">
      <motion.div
        layout
        className="mb-6 flex flex-wrap items-center justify-between gap-3"
      >
        <motion.div
          layout
          className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] p-1"
        >
          {(["organisation", "personal"] as const).map((s) => {
            const active = scope === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`relative rounded-full px-4 py-2 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  active ? "text-[var(--am-gold)]" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="bagmanScope"
                    className="absolute inset-0 rounded-full border border-white/[0.1] bg-white/[0.06] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                ) : null}
                <span className="relative z-10">
                  {s === "organisation" ? "Organisation" : "Personal"}
                </span>
              </button>
            );
          })}
        </motion.div>

        <div className="flex flex-wrap items-center gap-2">
          <motion.div
            layout
            className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] p-1 backdrop-blur-md"
          >
            {(["NGN", "USD"] as const).map((c) => {
              const active = currency === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrencyPersist(c)}
                  className={`relative rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                    active ? "text-zinc-100" : "text-zinc-500"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="bagmanCurrency"
                      className="absolute inset-0 rounded-full bg-[var(--desk-accent-muted)] border border-[var(--desk-accent-border)]"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  ) : null}
                  <span className="relative z-10">{c === "NGN" ? "₦ NGN" : "$ USD"}</span>
                </button>
              );
            })}
          </motion.div>
          <button
            type="button"
            onClick={() => void refreshFx()}
            className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500 hover:border-white/[0.12] hover:text-zinc-300"
          >
            {fxLabel}
            {!fx.unavailable ? (
              <span className="ml-1.5 tabular-nums text-zinc-600">
                1 USD = {fx.rate.toLocaleString()} NGN
              </span>
            ) : null}
          </button>
        </div>
      </motion.div>

      {deskFlags.length > 0 ? (
        <section className={`${BENTO} p-4`}>
          <p className="font-mono text-[10px] uppercase tracking-wider text-amber-200/90">
            Night Wire → Bagman queue
          </p>
          <ul className="mt-3 space-y-2">
            {deskFlags.slice(0, 8).map((f) => (
              <li
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/15 bg-amber-500/[0.04] px-3 py-2"
              >
                <span className="font-mono text-sm text-zinc-100">{f.symbol ?? "TOKEN"}</span>
                <span className="font-mono text-[10px] text-zinc-500">{f.mint.slice(0, 10)}…</span>
                <span className="rounded-full border border-amber-500/30 px-2 py-0.5 font-mono text-[9px] uppercase text-amber-100">
                  {f.status}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] text-zinc-600">
            Flagged from Night Wire token drawer — review before opening ledger size.
          </p>
        </section>
      ) : null}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        <article className={KPI_CARD}>
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Open positions</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-zinc-100">
            {metrics.openPositions}
          </p>
          <p className="mt-1 text-[10px] text-zinc-600">Active until fully exited</p>
        </article>
        <article className={KPI_CARD}>
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Realised PnL (30d)
          </p>
          <p
            className={`mt-2 font-mono text-2xl font-medium tabular-nums ${
              metrics.realisedPnlUsd >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {formatMoney(metrics.realisedPnlUsd, currency, fx, { signed: true })}
          </p>
          <p className="mt-1 text-[10px] text-zinc-600">Net realised · {currency}</p>
        </article>
        <article className={KPI_CARD}>
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Desk risk flag</p>
          <span
            className={`mt-3 inline-flex rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${riskGlow}`}
          >
            {riskLabel}
          </span>
          <p className="mt-2 text-[10px] leading-snug text-zinc-600">{metrics.deskRisk.message}</p>
        </article>
        <article className={KPI_CARD}>
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Unrealised PnL</p>
          <p
            className={`mt-2 font-mono text-2xl font-medium tabular-nums ${
              metrics.unrealisedPnlUsd === null
                ? "text-zinc-500"
                : metrics.unrealisedPnlUsd >= 0
                  ? "text-emerald-400"
                  : "text-rose-400"
            }`}
          >
            {unrealisedDisplay}
          </p>
          <p className="mt-1 text-[10px] text-zinc-600">Mark-to-market on open qty</p>
        </article>
        <article className={`${KPI_CARD} col-span-2 md:col-span-1`}>
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Win rate</p>
          <motion.div layout className="mt-1 flex items-center justify-between gap-2">
            <p className="font-mono text-2xl font-medium tabular-nums text-zinc-100">{winRateDisplay}</p>
            {metrics.winRatePct !== null ? <WinRateRing pct={metrics.winRatePct} /> : null}
          </motion.div>
          <p className="mt-1 text-[10px] text-zinc-600">
            {metrics.winRateEligibleCount > 0
              ? `${metrics.winRateEligibleCount} eligible closes`
              : "No eligible completed trades"}
          </p>
        </article>
      </div>

      <section className={BENTO}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-4 md:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-zinc-200">
              Open ledger
            </h2>
            <span className="rounded-full border border-[var(--desk-accent-border)] bg-[var(--desk-accent-muted)] px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[var(--desk-accent-text)]">
              {scope === "organisation" ? "Desk rollup" : "Your positions"}
            </span>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <label className="relative min-w-[12rem] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-600" />
              <input
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Search token or member…"
                className="w-full rounded-full border border-white/[0.08] bg-white/[0.03] py-2 pl-9 pr-3 font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-[var(--desk-accent-border)]"
              />
            </label>
            <label className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Sort
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as "pair" | "pnl")}
                className="cursor-pointer bg-transparent text-[var(--am-gold)] outline-none"
              >
                <option value="pair">Pair</option>
                <option value="pnl">PnL</option>
              </select>
            </label>
          </div>
        </div>

        <div className="hidden md:block">
          <table className="w-full text-left text-sm">
            <thead className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">
              <tr className="border-b border-white/[0.06]">
                <th className="px-5 py-3">Token / pair</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Side</th>
                <th className="px-4 py-3 text-right">Size</th>
                <th className="px-4 py-3 text-right">Entry</th>
                <th className="px-4 py-3 text-right">Mark</th>
                <th className="px-4 py-3 text-right">P&amp;L</th>
                <th className="px-4 py-3">Status</th>
                <th className="w-8 px-2" />
              </tr>
            </thead>
            <tbody>
              {openRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-sm text-zinc-500">
                    No open positions — verified trades will appear here after wallet sync.
                  </td>
                </tr>
              ) : null}
              {openRows.map((row) => {
                const pnlPct = openRowPnlPct(row);
                const expanded = expandedPos === row.id;
                return (
                  <Fragment key={row.id}>
                    <tr
                      onClick={() => setExpandedPos(expanded ? null : row.id)}
                      className="cursor-pointer border-t border-white/[0.04] transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <TokenAvatar symbol={row.ticker} size={32} />
                          <div>
                            <p className="font-medium text-zinc-100">{row.pair}</p>
                            <p className="font-mono text-[10px] text-zinc-600">{row.ticker}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <MemberPill label={row.memberLabel} />
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase ${statusPill(row.side)}`}
                        >
                          {row.side}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-zinc-300">
                        {row.sizeNative}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-zinc-500">
                        {formatPriceUsd(row.entryPriceUsd, currency, fx)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-zinc-300">
                        {formatPriceUsd(row.markPriceUsd, currency, fx)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-xs tabular-nums ${
                          pnlPct >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {pnlPct >= 0 ? "+" : ""}
                        {pnlPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase ${positionStatusPill(row.status)}`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-2 text-zinc-600">
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
                        />
                      </td>
                    </tr>
                    <AnimatePresence initial={false}>
                      {expanded ? (
                        <tr key={`${row.id}-detail`}>
                          <td colSpan={9} className="p-0">
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <PositionDetailBody position={row} currency={currency} fx={fx} />
                            </motion.div>
                          </td>
                        </tr>
                      ) : null}
                    </AnimatePresence>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-2 p-3 md:hidden">
          {openRows.length === 0 ? (
            <p className="px-2 py-8 text-center text-sm text-zinc-500">No open positions yet.</p>
          ) : null}
          {openRows.map((row) => {
            const pnlPct = openRowPnlPct(row);
            const expanded = expandedPos === row.id;
            return (
              <div key={row.id} className="overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() => setExpandedPos(expanded ? null : row.id)}
                  className="flex w-full flex-col gap-3 p-3 text-left"
                >
                  <motion.div layout className="flex items-start justify-between gap-2">
                    <StatsRowHeader row={row} pnlPct={pnlPct} expanded={expanded} />
                  </motion.div>
                </button>
                <AnimatePresence initial={false}>
                  {expanded ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <PositionDetailBody position={row} currency={currency} fx={fx} />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      <section className={`${BENTO} p-4 md:p-5`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-zinc-200">
              Desk performance
            </h2>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-zinc-600">
              Cumulative realised P&amp;L
            </p>
          </div>
          <div className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
            {(["7D", "30D", "90D", "ALL"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setChartRange(r)}
                className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase ${
                  chartRange === r
                    ? "bg-[var(--desk-accent-muted)] text-[var(--desk-accent-text)]"
                    : "text-zinc-500"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <CumulativePnlChart series={chartSeries} currency={currency} fx={fx} range={chartRange} />
      </section>

      <section className={BENTO}>
        <motion.div layout className="border-b border-white/[0.06] px-4 py-4 md:px-5">
          <h2 className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-zinc-200">
            Recent trade history
          </h2>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-zinc-600">
            Verified closes from the desk ledger
          </p>
        </motion.div>

        <div className="hidden md:block">
          <table className="w-full text-left text-sm">
            <thead className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">
              <tr className="border-b border-white/[0.06]">
                <th className="px-5 py-3">Token</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3 text-right">Entry</th>
                <th className="px-4 py-3 text-right">Exit</th>
                <th className="px-4 py-3 text-right">Realised</th>
                <th className="px-4 py-3 text-right">ROI</th>
                <th className="px-4 py-3">Closed</th>
                <th className="px-4 py-3">Ver.</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {closedRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-sm text-zinc-500">
                    No completed trades yet.
                  </td>
                </tr>
              ) : null}
              {closedRows.map((row) => {
                const expanded = expandedClosed === row.id;
                return (
                  <Fragment key={row.id}>
                    <tr
                      onClick={() => setExpandedClosed(expanded ? null : row.id)}
                      className="cursor-pointer border-t border-white/[0.04] hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <TokenAvatar symbol={row.ticker} size={32} />
                          <span className="font-medium text-zinc-100">{row.ticker}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <MemberPill label={row.memberLabel} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-zinc-500">
                        {formatPriceUsd(row.entryPriceUsd, currency, fx)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-zinc-300">
                        {formatPriceUsd(row.exitPriceUsd, currency, fx)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-xs tabular-nums ${
                          row.realisedPnlUsd >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {formatMoney(row.realisedPnlUsd, currency, fx, { signed: true })}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums ${
                            row.roiPct >= 0
                              ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                              : "border-rose-400/30 bg-rose-500/10 text-rose-300"
                          }`}
                        >
                          {row.roiPct >= 0 ? "+" : ""}
                          {row.roiPct.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-zinc-500">
                        {new Date(row.closedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <OnChainBadge verified={row.verification} />
                      </td>
                      <td className="px-2 text-zinc-600">
                        <ChevronDown className={`h-4 w-4 ${expanded ? "rotate-180" : ""}`} />
                      </td>
                    </tr>
                    <AnimatePresence initial={false}>
                      {expanded ? (
                        <tr>
                          <td colSpan={9} className="p-0">
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <ClosedDetailBody trade={row} currency={currency} fx={fx} />
                            </motion.div>
                          </td>
                        </tr>
                      ) : null}
                    </AnimatePresence>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-2 p-3 md:hidden">
          {closedRows.length === 0 ? (
            <p className="px-2 py-8 text-center text-sm text-zinc-500">No completed trades yet.</p>
          ) : null}
          {closedRows.map((row) => {
            const expanded = expandedClosed === row.id;
            return (
              <div key={row.id} className="overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() => setExpandedClosed(expanded ? null : row.id)}
                  className="w-full p-3 text-left"
                >
                  <ClosedMobileSummary row={row} expanded={expanded} />
                </button>
                <AnimatePresence initial={false}>
                  {expanded ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <ClosedDetailBody trade={row} currency={currency} fx={fx} />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}

function StatsRowHeader({
  row,
  pnlPct,
  expanded,
}: {
  row: OpenPosition;
  pnlPct: number;
  expanded: boolean;
}) {
  return (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <TokenAvatar symbol={row.ticker} size={36} />
        <div className="min-w-0">
          <p className="truncate font-medium text-zinc-100">{row.pair}</p>
          <MemberPill label={row.memberLabel} />
          <motion.div layout className="mt-2 flex flex-wrap gap-1.5">
            <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] ${statusPill(row.side)}`}>
              {row.side}
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 font-mono text-[9px] ${positionStatusPill(row.status)}`}
            >
              {row.status}
            </span>
          </motion.div>
        </div>
      </div>
      <motion.div layout className="flex shrink-0 flex-col items-end gap-1">
        <p
          className={`font-mono text-sm tabular-nums ${
            pnlPct >= 0 ? "text-emerald-400" : "text-rose-400"
          }`}
        >
          {pnlPct >= 0 ? "+" : ""}
          {pnlPct.toFixed(1)}%
        </p>
        <ChevronDown className={`h-4 w-4 text-zinc-600 ${expanded ? "rotate-180" : ""}`} />
      </motion.div>
    </>
  );
}

function ClosedMobileSummary({
  row,
  expanded,
}: {
  row: ClosedTrade;
  expanded: boolean;
}) {
  return (
    <motion.div layout className="flex items-start justify-between gap-2">
      <div className="flex gap-3">
        <TokenAvatar symbol={row.ticker} size={36} />
        <motion.div layout>
          <p className="font-medium text-zinc-100">{row.ticker}</p>
          <MemberPill label={row.memberLabel} />
          <p className="mt-2 font-mono text-[10px] text-zinc-500">
            Closed {new Date(row.closedAt).toLocaleDateString()}
          </p>
          <div className="mt-2">
            <OnChainBadge verified={row.verification} />
          </div>
        </motion.div>
      </div>
      <div className="text-right">
        <span
          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
            row.roiPct >= 0
              ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
              : "border-rose-400/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          {row.roiPct >= 0 ? "+" : ""}
          {row.roiPct.toFixed(1)}%
        </span>
        <ChevronDown className={`ml-auto mt-2 h-4 w-4 text-zinc-600 ${expanded ? "rotate-180" : ""}`} />
      </div>
    </motion.div>
  );
}