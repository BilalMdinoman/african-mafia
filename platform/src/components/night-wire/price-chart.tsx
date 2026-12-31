"use client";

import { motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";

const TIMEFRAMES = ["15M", "1H", "4H", "24H", "7D"] as const;

type Point = { t: number; p: number; v: number };

export function PriceChart({
  seriesByTf,
}: {
  seriesByTf: Record<string, Point[]>;
}) {
  const [tf, setTf] = useState<(typeof TIMEFRAMES)[number]>("24H");
  const [hover, setHover] = useState<{ x: number; price: string; label: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const data = seriesByTf[tf] ?? seriesByTf["24H"];
  const { path, volBars, minP, maxP } = useMemo(() => {
    const prices = data.map((d) => d.p);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const span = maxP - minP || 1;
    const w = 100;
    const h = 56;
    const path = data
      .map((d, i) => {
        const x = (i / (data.length - 1)) * w;
        const y = h - ((d.p - minP) / span) * (h - 4) - 2;
        return `${i === 0 ? "M" : "L"}${x},${y}`;
      })
      .join(" ");
    const maxV = Math.max(...data.map((d) => d.v));
    const volBars = data.map((d, i) => ({
      x: (i / data.length) * w,
      h: (d.v / maxV) * 14,
    }));
    return { path, volBars, minP, maxP };
  }, [data]);

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (data.length - 1));
    const pt = data[idx];
    if (!pt) return;
    setHover({
      x: ratio * 100,
      price: pt.p < 0.01 ? `$${pt.p.toFixed(6)}` : `$${pt.p.toFixed(4)}`,
      label: `${tf} · pt ${idx + 1}`,
    });
  }

  return (
    <div className="space-y-3">
      <div className="relative inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] p-0.5">
        {TIMEFRAMES.map((key) => {
          const active = tf === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTf(key)}
              className="relative rounded-full px-2.5 py-1 font-mono text-[10px] tracking-wider text-zinc-500"
            >
              {active ? (
                <motion.span
                  layoutId="wireChartTf"
                  className="absolute inset-0 rounded-full border border-white/10 bg-white/[0.08]"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              ) : null}
              <span className={active ? "relative text-[#F4F4F5]" : "relative"}>{key}</span>
            </button>
          );
        })}
      </div>

      <div className="relative rounded-xl border border-white/[0.06] bg-[#090A0F]/60 p-3">
        {hover ? (
          <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-lg border border-white/10 bg-[#11131A]/95 px-2 py-1 font-mono text-[10px] text-zinc-400">
            <span className="text-[#F4F4F5]">{hover.price}</span> · {hover.label}
          </div>
        ) : null}
        <svg
          ref={svgRef}
          viewBox="0 0 100 72"
          className="h-40 w-full touch-none"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          {volBars.map((b, i) => (
            <rect
              key={i}
              x={b.x}
              y={72 - b.h}
              width={100 / volBars.length - 0.2}
              height={b.h}
              fill="rgba(52,211,153,0.12)"
            />
          ))}
          <path d={path} fill="none" stroke="#34d399" strokeWidth="0.8" />
          {hover ? (
            <line
              x1={hover.x}
              x2={hover.x}
              y1={0}
              y2={72}
              stroke="rgba(255,255,255,0.15)"
              strokeDasharray="2 2"
            />
          ) : null}
        </svg>
        <div className="mt-1 flex justify-between font-mono text-[9px] text-zinc-600">
          <span>
            {minP < 0.01 ? minP.toExponential(2) : minP.toFixed(4)}
          </span>
          <span>
            {maxP < 0.01 ? maxP.toExponential(2) : maxP.toFixed(4)}
          </span>
        </div>
      </div>
    </div>
  );
}