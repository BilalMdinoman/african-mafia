export function NightWireEmpty() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-white/[0.08] bg-[#0B0D12]/90 px-6 py-10 text-center">
      <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-400/80">Night Wire</p>
      <h2 className="mt-2 text-lg font-medium text-zinc-100">No live reports yet</h2>
      <p className="mt-2 text-sm text-zinc-500">
        When Grok submits a token report to the ingest API, it will appear here with live DexScreener
        numbers. Members can also use{" "}
        <code className="text-zinc-400">GET /api/reports</code> while signed in.
      </p>
    </div>
  );
}