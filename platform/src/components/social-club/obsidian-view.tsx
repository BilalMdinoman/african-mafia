"use client";

import type { FeedItem, SocialClubData } from "@/lib/social-club/types";
import { motion } from "framer-motion";

const glassCard =
  "rounded-2xl border border-white/[0.07] bg-[#11131A]/80 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function LivePulse({ tone = "emerald" }: { tone?: "emerald" | "cyan" }) {
  const core = tone === "cyan" ? "bg-cyan-400" : "bg-emerald-400";
  const ping = tone === "cyan" ? "bg-cyan-400/70" : "bg-emerald-400/70";
  return (
    <span className="relative ml-1.5 inline-flex h-2 w-2 shrink-0">
      <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${ping}`} />
      <span className={`relative inline-flex h-2 w-2 rounded-full ${core}`} />
    </span>
  );
}

function KpiCard({
  label,
  value,
  hint,
  pulse,
  pulseTone,
}: {
  label: string;
  value: string;
  hint: string;
  pulse?: boolean;
  pulseTone?: "emerald" | "cyan";
}) {
  return (
    <motion.article
      variants={fadeUp}
      whileHover={{
        y: -2,
        transition: { type: "spring", stiffness: 420, damping: 28 },
      }}
      className={`group relative ${glassCard} p-5 transition-[border-color,box-shadow] duration-300 hover:border-white/15 hover:shadow-[0_0_40px_-12px_rgba(16,185,129,0.35),inset_0_1px_0_0_rgba(255,255,255,0.08)]`}
    >
      <p className="font-mono text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-3 flex items-center font-mono text-xl font-medium tabular-nums tracking-tight text-[#F4F4F5]">
        {value}
        {pulse ? <LivePulse tone={pulseTone} /> : null}
      </p>
      <p className="mt-2 text-xs tabular-nums text-zinc-500">{hint}</p>
    </motion.article>
  );
}

function tagPillClass(tag: string) {
  switch (tag) {
    case "CLEARANCE":
      return "border-amber-400/25 bg-amber-400/10 text-amber-200/90";
    case "NIGHT WIRE":
      return "border-violet-400/25 bg-violet-400/10 text-violet-200/90";
    case "MEMBER":
      return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200/90";
    case "BAGMAN":
      return "border-zinc-400/20 bg-zinc-400/10 text-zinc-300";
    default:
      return "border-white/10 bg-white/5 text-zinc-400";
  }
}

function tagDotClass(tag: string) {
  switch (tag) {
    case "CLEARANCE":
      return "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.55)]";
    case "NIGHT WIRE":
      return "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.45)]";
    case "MEMBER":
      return "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.45)]";
    case "BAGMAN":
      return "bg-amber-200/80 shadow-[0_0_8px_rgba(228,228,231,0.25)]";
    default:
      return "bg-zinc-500";
  }
}

function FeedTimelineRow({ item, isLast }: { item: FeedItem; isLast?: boolean }) {
  return (
    <motion.li variants={fadeUp} className="group relative pl-6">
      <span
        className={`absolute left-[7px] top-0 w-px bg-white/[0.06] ${isLast ? "h-[22px]" : "bottom-0"}`}
        aria-hidden
      />
      <span
        className="absolute left-[5px] top-[22px] z-[1] h-2 w-2 rounded-full bg-[#11131A] ring-2 ring-white/10"
        aria-hidden
      />
      <div
        className={`${glassCard} flex flex-col gap-3 px-4 py-3.5 transition-[border-color,background-color] duration-300 hover:border-white/[0.12] hover:bg-[#141722]/90 sm:flex-row sm:items-center sm:gap-4`}
      >
        <div className="flex min-w-[10.5rem] shrink-0 flex-wrap items-center gap-2">
          <span className="font-mono text-xs tabular-nums text-zinc-500">{item.time}</span>
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tagDotClass(item.tag)}`} />
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${tagPillClass(item.tag)}`}
          >
            {item.tag}
          </span>
        </div>
        <p className="min-w-0 flex-1 text-sm leading-relaxed text-[#F4F4F5]">{item.body}</p>
        <span
          className="hidden shrink-0 font-mono text-sm text-zinc-600 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-zinc-400 sm:inline"
          aria-hidden
        >
          →
        </span>
      </div>
    </motion.li>
  );
}

export function SocialClubObsidianView({ data: d }: { data: SocialClubData }) {
  const kpis = [
    {
      label: "Solana regime",
      value: d.regime.value,
      hint: d.regime.hint,
      pulse: true,
      pulseTone: "emerald" as const,
    },
    {
      label: "House intake",
      value: d.intake.value,
      hint: d.intake.hint,
      pulse: true,
      pulseTone: "emerald" as const,
    },
    {
      label: "Cleared members",
      value: d.members.value,
      hint: d.members.hint,
      pulse: false,
    },
    {
      label: "System health",
      value: d.health.value,
      hint: d.health.hint,
      pulse: true,
      pulseTone: "cyan" as const,
    },
  ];

  return (
    <div
      className="relative mx-auto max-w-5xl"
      style={{
        background:
          "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(16, 185, 129, 0.10), transparent)",
      }}
    >
      <motion.div initial="hidden" animate="show" variants={stagger} className="space-y-8">
        <motion.div
          variants={stagger}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {kpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </motion.div>

        <motion.section variants={fadeUp} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <h2 className="font-mono text-xs uppercase tracking-wider text-zinc-500">
              OPERATIONAL FEED
            </h2>
            <span className="font-mono text-xs uppercase tracking-wider text-zinc-500">
              {d.feed.length > 0 ? `LAST ${d.feed.length} EVENTS` : "LIVE FEED"}
            </span>
          </div>
          {d.feed.length === 0 ? (
            <div className={`${glassCard} px-5 py-8 text-center`}>
              <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-400/80">No events yet</p>
              <p className="mt-2 text-sm text-zinc-500">
                Ingest activity from Grok and house operations will appear here in real time.
              </p>
            </div>
          ) : (
            <motion.ul variants={stagger} className="space-y-3">
              {d.feed.map((item, index) => (
                <FeedTimelineRow key={item.id} item={item} isLast={index === d.feed.length - 1} />
              ))}
            </motion.ul>
          )}
        </motion.section>
      </motion.div>
    </div>
  );
}