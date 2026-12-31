"use client";

import { formatMoney } from "@/lib/bagman/fx";
import type { BagmanScope, DisplayCurrency, FxQuote } from "@/lib/bagman/types";
import { useMemo, useState } from "react";

type Range = "7D" | "30D" | "90D" | "ALL";

type Point = { at: Date; cumulativeUsd: number };

function seedFrom(scope: BagmanScope, range: Range) {
  const base = scope === "organisation" ? 1 : 2;
  const r = range === "7D" ? 3 : range === "30D" ? 4 : range === "90D" ? 5 : 6;
  return base * 10 + r;
}

function generateCurve(scope: BagmanScope, range: Range): Point[] {
  const days = range === "7D" ? 7 : range === "30D" ? 30 : range === "90D" ? 90 : 120;
  const count = range === "7D" ? 20 : 24;
  const seed = seedFrom(scope, range);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const start = new Date(now.getTime() - days * 86400000);
  let cum = scope === "personal" ? 180 : 420;
  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    const t = start.getTime() + ((now.getTime() - start.getTime()) * i) / (count - 1);
    const wave = Math.sin((i + seed) * 0.55) * (scope === "organisation" ? 85 : 55);
    const drift = (i / count) * (scope === "organisation" ? 320 : 190);
    cum += wave * 0.35 + drift * 0.08 - 12;
    out.push({ at: new Date(t), cumulativeUsd: cum });
  }
  return out;
}

function toDisplay(usd: number, currency: DisplayCurrency, fx: FxQuote) {
  if (currency === "USD") return usd;
  return fx.unavailable ? usd * 1550 : usd * fx.rate;
}

function formatAxis(v: number, currency: DisplayCurrency) {
  const sym = currency === "NGN" ? "₦" : "$";
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${sym}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}${sym}${Math.round(abs / 1000)}k`;
  return `${sign}${sym}${Math.round(abs)}`;
}

function formatDateTick(d: Date) {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function BagmanEquityChart({
  currency,
  fx,
  range,
  onRangeChange,
  scope,
  demoMode,
}: {
  currency: DisplayCurrency;
  fx: FxQuote;
  range: Range;
  onRangeChange: (r: Range) => void;
  scope: BagmanScope;
  demoMode: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const points = useMemo(() => generateCurve(scope, range), [scope, range]);
  const display = useMemo(
    () => points.map((p) => ({ ...p, y: toDisplay(p.cumulativeUsd, currency, fx) })),
    [points, currency, fx],
  );

  const w = 640;
  const h = 200;
  const padL = 52;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const values = display.map((p) => p.y);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const span = max - min || 1;

  const coords = display.map((p, i) => {
    const x = padL + (i / (display.length - 1)) * innerW;
    const y = padT + innerH - ((p.y - min) / span) * innerH;
    return { x, y, p, i };
  });

  const line = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const area = `${coords[0]!.x},${padT + innerH} ${line} ${coords[coords.length - 1]!.x},${padT + innerH}`;
  const zeroY = padT + innerH - ((0 - min) / span) * innerH;

  const first = display[0]!.y;
  const last = display[display.length - 1]!.y;
  const net = last - first;
  const pct = first !== 0 ? ((last - first) / Math.abs(first)) * 100 : 0;
  const hi = hover != null ? coords[hover] : null;
  const prevUsd = hi && hi.i > 0 ? points[hi.i - 1]!.cumulativeUsd : points[hi?.i ?? 0]?.cumulativeUsd ?? 0;
  const dailyUsd = hi ? points[hi.i]!.cumulativeUsd - prevUsd : 0;

  const yTicks = [max, max * 0.5 + min * 0.5, 0, min].filter((v, i, a) => a.indexOf(v) === i);
  const xTickIdx = [0, Math.floor(display.length / 4), Math.floor(display.length / 2), Math.floor((display.length * 3) / 4), display.length - 1];

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Cumulative realised PnL
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xl font-semibold tabular-nums text-zinc-100">
              {formatMoney(
                points[points.length - 1]!.cumulativeUsd - points[0]!.cumulativeUsd,
                currency,
                fx,
                { signed: true },
              )}
            </span>
            <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] tabular-nums text-emerald-300 shadow-[0_0_12px_-2px_var(--desk-accent-glow)]">
              {pct >= 0 ? "+" : ""}
              {pct.toFixed(1)}%
            </span>
          </div>
        </div>
        <div className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
          {(["7D", "30D", "90D", "ALL"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRangeChange(r)}
              className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase ${
                range === r ? "bg-[var(--desk-accent-muted)] text-[var(--desk-accent-text)]" : "text-zinc-500"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {!demoMode ? (
        <p className="mb-2 text-center text-xs text-zinc-500">Live wallet sync will replace demonstration curve.</p>
      ) : null}

      <svg viewBox={`0 0 ${w} ${h}`} className="h-52 w-full" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="bagmanEquityFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--desk-accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#0B0D12" stopOpacity="0" />
          </linearGradient>
        </defs>
        {yTicks.map((v, i) => {
          const y = padT + innerH - ((v - min) / span) * innerH;
          return (
            <g key={i}>
              <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray="4 6" />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-zinc-600 text-[9px] font-mono tabular-nums"
              >
                {formatAxis(v, currency)}
              </text>
            </g>
          );
        })}
        <line x1={padL} x2={w - padR} y1={zeroY} y2={zeroY} stroke="var(--desk-accent)" strokeOpacity={0.35} strokeDasharray="6 4" />
        <polygon fill="url(#bagmanEquityFill)" points={area} />
        <polyline fill="none" stroke="var(--desk-accent)" strokeWidth={2} points={line} strokeLinecap="round" strokeLinejoin="round" />
        {xTickIdx.map((idx) => (
          <text
            key={idx}
            x={coords[idx]!.x}
            y={h - 6}
            textAnchor="middle"
            className="fill-zinc-600 text-[9px] font-mono"
          >
            {formatDateTick(display[idx]!.at)}
          </text>
        ))}
        {coords.map((c) => (
          <rect
            key={c.i}
            x={c.x - innerW / display.length / 2}
            y={padT}
            width={innerW / display.length}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(c.i)}
            onTouchStart={() => setHover(c.i)}
          />
        ))}
        {hi ? (
          <>
            <line x1={hi.x} x2={hi.x} y1={padT} y2={padT + innerH} stroke="var(--desk-accent)" strokeOpacity={0.4} strokeDasharray="4 4" />
            <circle cx={hi.x} cy={hi.y} r={5} fill="var(--desk-accent-bright)" stroke="#0B0D12" strokeWidth={2} />
          </>
        ) : null}
      </svg>

      {hi ? (
        <div className="mt-3 inline-block rounded-xl border border-white/10 bg-[#11131A]/95 px-3 py-2 shadow-xl backdrop-blur-md">
          <p className="font-mono text-[10px] text-zinc-500">{hi.p.at.toLocaleDateString()}</p>
          <p className="font-mono text-sm tabular-nums text-zinc-100">
            {formatMoney(points[hi.i]!.cumulativeUsd, currency, fx, { signed: true })} cumulative
          </p>
          <p className={`font-mono text-[11px] tabular-nums ${dailyUsd >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
            Daily {formatMoney(dailyUsd, currency, fx, { signed: true })}
          </p>
        </div>
      ) : null}
    </div>
  );
}