export function SectionIntro({
  index,
  title,
  lede,
}: {
  index: string;
  title: string;
  lede: string;
}) {
  return (
    <header data-desk-reveal className="desk-section-head">
      <p className="font-mono text-[10px] tracking-[0.2em] text-am-gold">{index}</p>
      <h1 className="mt-2 text-2xl font-medium tracking-tight md:text-3xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-am-meta">{lede}</p>
    </header>
  );
}

export function DemoRibbon() {
  return (
    <div className="desk-demo-ribbon font-mono" aria-hidden>
      <span>DEMO DATA</span>
      <span>STYLE PREVIEW</span>
      <span>DEMO DATA</span>
      <span>STYLE PREVIEW</span>
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  children,
  className = "",
  flush,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section
      data-desk-reveal
      className={`overflow-hidden rounded-sm border border-am-hairline bg-am-panel ${className}`}
    >
      <div className="flex items-baseline justify-between gap-4 border-b border-am-hairline px-4 py-3 md:px-5">
        <h2 className="font-mono text-[10px] tracking-[0.16em] text-am-gold">{title}</h2>
        {subtitle ? (
          <span className="font-mono text-[10px] tracking-wider text-am-meta">{subtitle}</span>
        ) : null}
      </div>
      <div className={flush ? "" : "p-4 md:p-5"}>{children}</div>
    </section>
  );
}

const toneBorder: Record<string, string> = {
  positive: "border-l-am-positive",
  caution: "border-l-am-caution",
  risk: "border-l-am-risk",
  neutral: "border-l-am-hairline",
};

export function FeedRow({
  time,
  tag,
  body,
  tone = "neutral",
}: {
  time: string;
  tag: string;
  body: string;
  tone?: "neutral" | "positive" | "caution" | "risk";
}) {
  return (
    <article
      data-desk-item
      className={`desk-feed-row border border-am-hairline border-l-2 bg-am-surface/40 px-4 py-3 ${toneBorder[tone]}`}
    >
      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-wider text-am-meta">
        <span>{time}</span>
        <span className="text-am-gold">{tag}</span>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-am-ink">{body}</p>
    </article>
  );
}

export function GradeBadge({ grade }: { grade: string }) {
  const tone =
    grade === "A"
      ? "text-am-positive"
      : grade === "B"
        ? "text-am-ink"
        : grade === "C"
          ? "text-am-caution"
          : "text-am-risk";
  return <span className={`font-mono text-xs font-medium tabular-nums ${tone}`}>{grade}</span>;
}

export function DeskBadge({
  desk,
}: {
  desk: "BUY" | "WATCH" | "PASS";
}) {
  const cls =
    desk === "BUY"
      ? "border-am-positive/40 text-am-positive"
      : desk === "WATCH"
        ? "border-am-caution/40 text-am-caution"
        : "border-am-meta/40 text-am-meta";
  return (
    <span className={`rounded border px-2 py-0.5 font-mono text-[10px] tracking-wider ${cls}`}>
      {desk}
    </span>
  );
}