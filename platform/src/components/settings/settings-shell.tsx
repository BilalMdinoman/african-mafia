"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SETTINGS_SECTIONS } from "./settings-nav";

const BENTO =
  "rounded-2xl border border-white/[0.07] bg-[#0B0D12]/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-xl";

export function SettingsShell({
  children,
  showAdmin,
}: {
  children: React.ReactNode;
  showAdmin: boolean;
}) {
  const pathname = usePathname();
  const sections = SETTINGS_SECTIONS.filter((s) => !s.founderOnly || showAdmin);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 lg:flex-row">
      <nav className={`${BENTO} shrink-0 p-3 lg:w-56`}>
        <p className="px-2 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
          Settings
        </p>
        <ul className="space-y-1">
          {sections.map((s) => {
            const active = pathname === s.href || pathname.startsWith(`${s.href}/`);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    active
                      ? "bg-[var(--desk-accent-muted)] text-[var(--desk-accent-text)]"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  }`}
                >
                  <span className="font-mono text-[10px] text-zinc-600">{s.index}</span>
                  {s.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <Link
          href="/app/membership"
          className="mt-4 block rounded-xl border border-white/[0.08] px-3 py-2 text-center font-mono text-[10px] uppercase tracking-wider text-zinc-500 hover:text-[var(--am-gold)]"
        >
          Membership &amp; billing
        </Link>
      </nav>
      <div className={`${BENTO} min-w-0 flex-1 p-5 md:p-6`}>{children}</div>
    </div>
  );
}