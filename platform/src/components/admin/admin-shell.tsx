"use client";

import {
  Bot,
  CalendarDays,
  LayoutGrid,
  Search,
  Settings,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { OperatorAvatar } from "@/components/desk/operator-avatar";
import type { DeskOperator } from "@/lib/desk-operator";
import { operatorHeaderTitle } from "@/lib/desk-operator";

const NAV = [
  { href: "/app/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/app/admin/members", label: "Members", icon: Users },
  { href: "/app/admin/payments", label: "Payments", icon: Wallet },
  { href: "/app/admin/meetings", label: "Meetings", icon: CalendarDays },
  { href: "/app/admin/configuration", label: "Configuration", icon: Settings },
  { href: "/app/admin/rey", label: "REY", icon: Bot },
] as const;

function navActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname.startsWith(href);
}

export function AdminShell({
  children,
  operator,
}: {
  children: ReactNode;
  operator: DeskOperator;
}) {
  const pathname = usePathname();
  const title = operatorHeaderTitle(operator);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row">
      <aside className="shrink-0 border-b border-white/[0.06] bg-[#08090C] lg:w-56 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-4 lg:px-5">
          <Image src="/icons/icon-192.png" alt="" width={36} height={36} className="rounded-lg" />
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-500">
              African Mafia
            </p>
            <p className="text-sm font-medium text-zinc-100">Founder desk</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible lg:p-3">
          {NAV.map((item) => {
            const active = navActive(pathname, item.href, "exact" in item ? item.exact : false);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-[var(--am-gold)]/12 text-[var(--am-gold)]"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="hidden border-t border-white/[0.06] p-4 lg:block">
          <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider text-[var(--am-gold)]">
            <Shield className="h-3 w-3" />
            Founder access
          </p>
          <p className="mt-1 text-[11px] text-zinc-600">Server-gated control centre</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3 md:px-6">
          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
            <input
              type="search"
              readOnly
              placeholder="Search members, payments, meetings…"
              className="w-full rounded-full border border-white/[0.07] bg-white/[0.03] py-2 pl-9 pr-3 text-sm text-zinc-500"
              aria-label="Search (coming soon)"
            />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-zinc-200">{title}</p>
              <p className="font-mono text-[9px] uppercase text-zinc-600">Founder</p>
            </div>
            <OperatorAvatar operator={operator} size={36} />
          </div>
        </header>
        <main className="flex-1 px-4 py-5 md:px-6 md:py-6">{children}</main>
      </div>
    </div>
  );
}