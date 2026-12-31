"use client";

import type { WireToken } from "@/lib/wire/types";
import { motion } from "framer-motion";
import { Check, Copy, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { MiniSparkline } from "./mini-sparkline";
import { TokenAvatar } from "./token-avatar";
import { TokenDrawer } from "./token-drawer";
import { changePillClass, gradeSquareClass, stancePillClass } from "./wire-badges";

const wireTableCard =
  "rounded-2xl border border-white/[0.07] bg-[#0B0D12]/90 shadow-2xl backdrop-blur-xl";

type FilterId = "all" | "buy" | "watchlist" | "grade-ab";

const FILTERS: { id: FilterId; label: (n: number, tokens: WireToken[]) => string }[] = [
  { id: "all", label: (n) => `All (${n})` },
  { id: "buy", label: (_, t) => `Buy Stance (${t.filter((x) => x.desk === "BUY").length})` },
  { id: "watchlist", label: (_, t) => `Watchlist (${t.filter((x) => x.desk === "WATCH").length})` },
  {
    id: "grade-ab",
    label: (_, t) => `Grade A/B (${t.filter((x) => x.grade === "A" || x.grade === "B").length})`,
  },
];

const rowFade = {
  hidden: { opacity: 0, y: 10 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.28 },
  }),
};

function truncateMint(mint: string) {
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`;
}

function CopyMintButton({ mint }: { mint: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void navigator.clipboard.writeText(mint).then(() => {
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        });
      }}
      className="flex h-6 w-6 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.03] text-zinc-500 hover:text-zinc-300"
      aria-label="Copy contract address"
    >
      {ok ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

export function NightWireObsidianView({ tokens }: { tokens: WireToken[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterId>("all");
  const [selected, setSelected] = useState<WireToken | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tokens.filter((t) => {
      if (filter === "buy" && t.desk !== "BUY") return false;
      if (filter === "watchlist" && t.desk !== "WATCH") return false;
      if (filter === "grade-ab" && t.grade !== "A" && t.grade !== "B") return false;
      if (!q) return true;
      return (
        t.symbol.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.mint.toLowerCase().includes(q)
      );
    });
  }, [tokens, query, filter]);

  return (
    <div
      className="relative mx-auto max-w-6xl"
      style={{
        background:
          "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(16, 185, 129, 0.08), transparent)",
      }}
    >
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ticker or CA..."
            className="w-full rounded-2xl border border-white/[0.08] bg-[#11131A]/60 py-2.5 pl-10 pr-4 font-mono text-sm text-[#F4F4F5] placeholder:text-zinc-600 focus:border-emerald-500/30 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="relative flex flex-wrap rounded-full border border-white/[0.08] bg-[#11131A]/40 p-0.5">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className="relative rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500"
                >
                  {active ? (
                    <motion.span
                      layoutId="wireFilterPill"
                      className="absolute inset-0 rounded-full border border-white/10 bg-white/[0.08]"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  ) : null}
                  <span className={active ? "relative text-[#F4F4F5]" : "relative"}>
                    {f.label(tokens.length, tokens)}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="hidden items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-emerald-400/80 sm:inline-flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            LIVE WIRE · {tokens.length} REPORTS
          </span>
        </div>
      </div>

      <div className={`${wireTableCard} overflow-hidden`}>
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3 md:px-5">
          <span className="font-mono text-xs uppercase tracking-wider text-zinc-500">ACTIVE WIRE</span>
          <span className="font-mono text-xs uppercase tracking-wider text-zinc-500 sm:hidden">
            LIVE · {tokens.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3 font-medium md:px-5">Token</th>
                <th className="px-4 py-3 font-medium">Mcap</th>
                <th className="px-4 py-3 font-medium">Liquidity</th>
                <th className="px-4 py-3 font-medium">24h</th>
                <th className="px-4 py-3 font-medium">Grade</th>
                <th className="px-4 py-3 font-medium md:pr-5">Desk</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, i) => (
                <motion.tr
                  key={row.id}
                  custom={i}
                  initial="hidden"
                  animate="show"
                  variants={rowFade}
                  onClick={() => setSelected(row)}
                  className="group cursor-pointer border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]"
                >
                  <td className="px-4 py-3.5 md:px-5">
                    <div className="flex items-center gap-3">
                      <TokenAvatar symbol={row.symbol} logoUrl={row.logoUrl} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#F4F4F5]">{row.symbol}</span>
                          <CopyMintButton mint={row.mint} />
                        </div>
                        <p className="text-xs text-zinc-500">{row.name}</p>
                        <p className="font-mono text-[10px] text-zinc-600">{truncateMint(row.mint)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-[#F4F4F5]">{row.mcap}</td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-zinc-400">{row.liquidity}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[11px] tabular-nums ${changePillClass(row.change)}`}
                      >
                        {row.change}
                      </span>
                      <MiniSparkline values={row.sparkline} positive={row.change.startsWith("+")} />
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-sm font-semibold ${gradeSquareClass(row.grade)}`}
                    >
                      {row.grade}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 md:pr-5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${stancePillClass(row.desk)}`}
                      >
                        {row.desk}
                      </span>
                      <span className="text-zinc-600 transition-transform group-hover:translate-x-1 group-hover:text-zinc-400">
                        →
                      </span>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-zinc-500">No tokens match this filter.</p>
        ) : null}
      </div>

      <TokenDrawer token={selected} onClose={() => setSelected(null)} />
    </div>
  );
}