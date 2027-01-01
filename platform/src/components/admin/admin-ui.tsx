"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export const adminInput =
  "w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-[var(--am-gold)]/40 focus:outline-none focus:ring-1 focus:ring-[var(--am-gold)]/25";

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-white/[0.06] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-lg font-medium tracking-tight text-zinc-50 md:text-xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-zinc-500">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function AdminCard({
  children,
  className = "",
  title,
  subtitle,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-white/[0.07] bg-[#0B0D12]/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] ${className}`}
    >
      {title ? (
        <header className="border-b border-white/[0.06] px-4 py-3 md:px-5">
          <h2 className="text-sm font-medium text-zinc-200">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-600">
              {subtitle}
            </p>
          ) : null}
        </header>
      ) : null}
      <div className="p-4 md:p-5">{children}</div>
    </section>
  );
}

export function AdminStat({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "gold" | "warn" | "danger";
}) {
  const valueTone =
    tone === "gold"
      ? "text-[var(--am-gold)]"
      : tone === "warn"
        ? "text-amber-400"
        : tone === "danger"
          ? "text-rose-400"
          : "text-zinc-100";
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-3">
      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-zinc-600">{label}</p>
      <p className={`mt-1 font-mono text-2xl tabular-nums tracking-tight ${valueTone}`}>{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-zinc-500">{hint}</p> : null}
    </div>
  );
}

export function AdminTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 border-b border-white/[0.06] pb-px">
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={`rounded-t-lg px-3 py-2 font-mono text-[10px] uppercase tracking-wider transition-colors ${
              on
                ? "border border-b-0 border-white/[0.08] bg-[#0B0D12] text-[var(--am-gold)]"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {t.label}
            {t.count != null ? (
              <span className="ml-1.5 rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-zinc-400">
                {t.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function AdminBadge({
  children,
  variant = "neutral",
}: {
  children: ReactNode;
  variant?: "neutral" | "gold" | "success" | "danger" | "warn";
}) {
  const styles = {
    neutral: "border-zinc-600/40 bg-zinc-500/10 text-zinc-400",
    gold: "border-[var(--am-gold)]/35 bg-[var(--am-gold)]/10 text-[var(--am-gold)]",
    success: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
    danger: "border-rose-500/35 bg-rose-500/10 text-rose-300",
    warn: "border-amber-500/35 bg-amber-500/10 text-amber-200",
  }[variant];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wide ${styles}`}
    >
      {children}
    </span>
  );
}

export function AdminTable({
  columns,
  children,
  empty,
}: {
  columns: string[];
  children: ReactNode;
  empty?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-white/[0.06] bg-white/[0.02]">
            {columns.map((c) => (
              <th
                key={c}
                className="px-3 py-2.5 font-mono text-[9px] font-medium uppercase tracking-wider text-zinc-500"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">{children}</tbody>
      </table>
      {!children ? (
        <p className="px-3 py-8 text-center text-sm text-zinc-500">{empty ?? "No records"}</p>
      ) : null}
    </div>
  );
}

export function AdminPrimaryButton({
  children,
  onClick,
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center justify-center rounded-full border border-[var(--am-gold)]/45 bg-[var(--am-gold)]/15 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--am-gold)] transition-colors hover:bg-[var(--am-gold)]/25 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function AdminGhostButton({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center justify-center rounded-full border border-white/[0.1] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function AdminBackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 hover:text-[var(--am-gold)]"
    >
      {children}
    </Link>
  );
}