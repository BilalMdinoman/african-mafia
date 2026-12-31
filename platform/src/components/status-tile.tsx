export function StatusTile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "neutral" | "positive" | "caution" | "risk";
}) {
  const toneClass =
    tone === "positive"
      ? "text-am-positive"
      : tone === "caution"
        ? "text-am-caution"
        : tone === "risk"
          ? "text-am-risk"
          : "text-am-ink";

  return (
    <div data-desk-item className="desk-stat-tile rounded-sm border border-am-hairline bg-am-panel p-4">
      <div className="font-mono text-[10px] uppercase tracking-wider text-am-meta">{label}</div>
      <div className={`mt-2 text-lg font-medium tabular-nums ${toneClass}`}>{value}</div>
      {hint ? <div className="mt-1 text-xs text-am-meta">{hint}</div> : null}
    </div>
  );
}