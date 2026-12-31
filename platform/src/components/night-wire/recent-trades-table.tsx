"use client";

import type { WireRecentTrade } from "@/lib/demo-data";

export function RecentTradesTable({ trades }: { trades: WireRecentTrade[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-[#07080C]/60">
      <div className="border-b border-white/[0.06] px-3 py-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          Recent trades
        </span>
      </div>
      <div className="max-h-[200px] overflow-y-auto">
        <table className="w-full text-left font-mono text-[11px]">
          <thead className="sticky top-0 bg-[#0B0D12]/95 backdrop-blur-sm">
            <tr className="text-[9px] uppercase tracking-wider text-zinc-600">
              <th className="px-3 py-2 font-medium">Time</th>
              <th className="px-2 py-2 font-medium">Type</th>
              <th className="px-2 py-2 font-medium text-right">USD</th>
              <th className="hidden px-2 py-2 font-medium text-right sm:table-cell">SOL</th>
              <th className="px-3 py-2 font-medium text-right">Maker</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((t) => (
              <tr key={t.id} className="border-t border-white/[0.03] text-zinc-400">
                <td className="px-3 py-1.5 tabular-nums text-zinc-500">{t.time}</td>
                <td className="px-2 py-1.5">
                  <span
                    className={
                      t.type === "BUY"
                        ? "text-emerald-400/95"
                        : "text-rose-400/95"
                    }
                  >
                    {t.type}
                  </span>
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums text-[#F4F4F5]">{t.usd}</td>
                <td className="hidden px-2 py-1.5 text-right tabular-nums sm:table-cell">{t.sol}</td>
                <td className="px-3 py-1.5 text-right text-zinc-500">{t.maker}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}