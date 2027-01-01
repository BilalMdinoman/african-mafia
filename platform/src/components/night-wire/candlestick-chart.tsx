"use client";

import { motion } from "framer-motion";
import type { OhlcBar } from "@/lib/wire/types";
import { useMemo, useRef, useState } from "react";

const TIMEFRAMES = ["5M", "15M", "1H", "4H", "1D"] as const;
export type ChartTf = (typeof TIMEFRAMES)[number];

function formatPrice(p: number) {
  if (p < 0.0001) return `$${p.toExponential(2)}`;
  if (p < 0.01) return `$${p.toFixed(6)}`;
  if (p < 1) return `$${p.toFixed(4)}`;
  return `$${p.toFixed(2)}`;
}

function formatAxis(p: number) {
  if (p < 0.0001) return p.toExponential(1);
  if (p < 0.01) return p.toFixed(5);
  if (p < 1) return p.toFixed(4);
  return p.toFixed(2);
}

export function CandlestickChart({
  seriesByTf,
  liveTick = 0,
}: {
  seriesByTf: Record<ChartTf, OhlcBar[]>;
  liveTick?: number;
}) {
  const [tf, setTf] = useState<ChartTf>("1H");
  const [hover, setHover] = useState<{
    idx: number;
    xPct: number;
    bar: OhlcBar;
    label: string;
  } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const data = seriesByTf[tf] ?? seriesByTf["1H"];

  const layout = useMemo(() => {
    const lows = data.map((d) => d.l);
    const highs = data.map((d) => d.h);
    const minP = Math.min(...lows);
    const maxP = Math.max(...highs);
    const span = maxP - minP || maxP * 0.02 || 1;
    const pad = span * 0.06;
    const yMin = minP - pad;
    const yMax = maxP + pad;
    const ySpan = yMax - yMin;

    const chartW = 100;
    const chartH = 52;
    const volH = 14;
    const maxV = Math.max(...data.map((d) => d.v), 1);
    const barW = chartW / data.length;

    const candles = data.map((d, i) => {
      const x = i * barW + barW * 0.15;
      const w = barW * 0.7;
      const y = (v: number) => chartH - ((v - yMin) / ySpan) * chartH;
      const bodyTop = y(Math.max(d.o, d.c));
      const bodyBot = y(Math.min(d.o, d.c));
      const bodyH = Math.max(bodyBot - bodyTop, 0.35);
      const up = d.c >= d.o;
      return {
        x,
        w,
        yHigh: y(d.h),
        yLow: y(d.l),
        bodyTop,
        bodyH,
        up,
        volH: (d.v / maxV) * volH,
        volX: i * barW + barW * 0.2,
        volW: barW * 0.6,
      };
    });

    const gridSteps = 5;
    const gridLines = Array.from({ length: gridSteps }, (_, i) => {
      const price = yMin + (ySpan * i) / (gridSteps - 1);
      const y = chartH - ((price - yMin) / ySpan) * chartH;
      return { y, price };
    });

    const xLabels = [
      { idx: 0, label: data[0]?.label ?? "" },
      { idx: Math.floor(data.length / 2), label: data[Math.floor(data.length / 2)]?.label ?? "" },
      { idx: data.length - 1, label: data[data.length - 1]?.label ?? "" },
    ].filter((x) => x.label);

    return { candles, gridLines, chartH, volH, barW, yMin, yMax, xLabels, totalH: chartH + volH + 2 };
  }, [data]);

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const idx = Math.min(data.length - 1, Math.floor(ratio * data.length));
    const bar = data[idx];
    if (!bar) return;
    setHover({
      idx,
      xPct: ((idx + 0.5) / data.length) * 100,
      bar,
      label: bar.label,
    });
  }

  const h = layout.totalH;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative inline-flex rounded-lg border border-white/[0.08] bg-white/[0.02] p-0.5">
          {TIMEFRAMES.map((key) => {
            const active = tf === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTf(key)}
                className="relative rounded-md px-2.5 py-1 font-mono text-[10px] tracking-wider text-zinc-500"
              >
                {active ? (
                  <motion.span
                    layoutId="terminalChartTf"
                    className="absolute inset-0 rounded-md border border-white/10 bg-white/[0.08]"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                ) : null}
                <span className={active ? "relative text-[#F4F4F5]" : "relative"}>{key}</span>
              </button>
            );
          })}
        </div>
        {hover ? (
          <p className="font-mono text-[10px] tabular-nums text-zinc-500">
            <span className="text-zinc-400">{hover.label}</span>
            {" · "}
            O <span className="text-[#F4F4F5]">{formatPrice(hover.bar.o)}</span>
            {" H "}
            <span className="text-emerald-400/90">{formatPrice(hover.bar.h)}</span>
            {" L "}
            <span className="text-rose-400/90">{formatPrice(hover.bar.l)}</span>
            {" C "}
            <span className="text-[#F4F4F5]">{formatPrice(hover.bar.c)}</span>
          </p>
        ) : (
          <p className="font-mono text-[10px] text-zinc-600">Hover chart for OHLC</p>
        )}
      </div>

      <div className="relative rounded-xl border border-white/[0.06] bg-[#07080C]/80">
        <div className="pointer-events-none absolute right-2 top-2 bottom-[calc(14%+8px)] z-10 flex flex-col justify-between py-1 font-mono text-[9px] tabular-nums text-zinc-600">
          {layout.gridLines
            .slice()
            .reverse()
            .map((g) => (
              <span key={g.price}>{formatAxis(g.price)}</span>
            ))}
        </div>
        <svg
          ref={svgRef}
          viewBox={`0 0 100 ${h}`}
          className="h-[220px] w-full touch-none pr-10"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          {layout.gridLines.map((g) => (
            <line
              key={g.price}
              x1={0}
              x2={100}
              y1={g.y}
              y2={g.y}
              stroke="rgba(255,255,255,0.04)"
              strokeWidth="0.15"
            />
          ))}
          {layout.candles.map((c, i) => {
            const isLast = i === layout.candles.length - 1;
            return (
            <g key={isLast ? `last-${liveTick}-${i}` : i}>
              <line
                x1={c.x + c.w / 2}
                x2={c.x + c.w / 2}
                y1={c.yHigh}
                y2={c.yLow}
                stroke={c.up ? "#34d399" : "#fb7185"}
                strokeWidth="0.25"
              />
              {isLast ? (
                <motion.rect
                  animate={{ opacity: [0.75, 1, 0.92] }}
                  transition={{ duration: 0.45 }}
                  x={c.x}
                  y={c.bodyTop}
                  width={c.w}
                  height={c.bodyH}
                  fill={c.up ? "#34d399" : "#fb7185"}
                />
              ) : (
                <rect
                  x={c.x}
                  y={c.bodyTop}
                  width={c.w}
                  height={c.bodyH}
                  fill={c.up ? "#34d399" : "#fb7185"}
                  opacity={0.92}
                />
              )}
              <rect
                x={c.volX}
                y={layout.chartH + 2 + (layout.volH - c.volH)}
                width={c.volW}
                height={c.volH}
                fill={c.up ? "rgba(52,211,153,0.35)" : "rgba(251,113,133,0.35)"}
              />
            </g>
          );
          })}
          {hover ? (
            <line
              x1={(hover.idx + 0.5) * layout.barW}
              x2={(hover.idx + 0.5) * layout.barW}
              y1={0}
              y2={h}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.2"
              strokeDasharray="1.5 1.5"
            />
          ) : null}
          {layout.xLabels.map((xl) => (
            <text
              key={xl.idx}
              x={(xl.idx + 0.5) * layout.barW}
              y={h - 0.5}
              textAnchor="middle"
              fill="rgba(113,113,122,0.9)"
              fontSize="2.2"
              fontFamily="ui-monospace, monospace"
            >
              {xl.label}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}