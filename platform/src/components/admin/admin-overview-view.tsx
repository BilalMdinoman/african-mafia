"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AdminBadge,
  AdminCard,
  AdminGhostButton,
  AdminPageHeader,
  AdminPrimaryButton,
  AdminStat,
} from "@/components/admin/admin-ui";

type Overview = {
  metrics: {
    totalMembers: number;
    activeMembers: number;
    pendingApplications: number;
    pendingPayments: number;
    expiredMembers: number;
    suspendedMembers: number;
    revenueNgn: number;
    revenueUsd: number;
  };
  chart: { month: string; revenueNgn: number }[];
  upcomingMeetings: {
    id: string;
    title: string;
    status: string;
    scheduled_start: string;
  }[];
  recentActivity: {
    id: string;
    action: string;
    entity_type: string | null;
    created_at: string;
  }[];
  system: { supabase: boolean; serviceRole: boolean };
};

export function AdminOverviewView() {
  const [data, setData] = useState<Overview | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/admin/overview")
      .then(async (r) => {
        if (!r.ok) throw new Error("Could not load overview");
        return r.json() as Promise<Overview>;
      })
      .then(setData)
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err) {
    return <p className="text-sm text-rose-400">{err}</p>;
  }

  if (!data) {
    return <p className="text-sm text-zinc-500">Loading organisation metrics…</p>;
  }

  const maxRev = Math.max(1, ...data.chart.map((c) => c.revenueNgn));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Overview"
        description="Live organisation metrics from your Supabase house ledger — no sample data."
        action={
          <Link href="/app/admin/members">
            <AdminPrimaryButton>Verify newcomers</AdminPrimaryButton>
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <AdminStat label="Total members" value={data.metrics.totalMembers} />
        <AdminStat label="Cleared / active" value={data.metrics.activeMembers} tone="gold" />
        <AdminStat label="Pending applications" value={data.metrics.pendingApplications} tone="warn" />
        <AdminStat label="Pending payments" value={data.metrics.pendingPayments} tone="warn" />
        <AdminStat label="Expired subs" value={data.metrics.expiredMembers} tone="danger" />
        <AdminStat label="Suspended" value={data.metrics.suspendedMembers} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <AdminCard className="lg:col-span-2" title="Verified revenue (NGN)" subtitle="By calendar month">
          {data.chart.length === 0 ? (
            <p className="text-sm text-zinc-500">No verified payments yet.</p>
          ) : (
            <div className="flex h-40 items-end gap-2">
              {data.chart.map((c) => (
                <div key={c.month} className="flex flex-1 flex-col items-center gap-1">
                  <RevenueBar height={(c.revenueNgn / maxRev) * 100} />
                  <span className="font-mono text-[9px] text-zinc-600">{c.month.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 font-mono text-xs text-zinc-400">
            Lifetime NGN ₦{data.metrics.revenueNgn.toLocaleString()}
            {data.metrics.revenueUsd > 0
              ? ` · USD $${data.metrics.revenueUsd.toLocaleString()}`
              : ""}
          </p>
        </AdminCard>

        <AdminCard title="System status">
          <ul className="space-y-2 text-sm">
            <li className="flex items-center justify-between">
              <span className="text-zinc-500">Database</span>
              <AdminBadge variant="success">Connected</AdminBadge>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-zinc-500">Service role</span>
              <AdminBadge variant={data.system.serviceRole ? "success" : "danger"}>
                {data.system.serviceRole ? "OK" : "Missing"}
              </AdminBadge>
            </li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/app/admin/meetings">
              <AdminGhostButton>Meetings</AdminGhostButton>
            </Link>
            <Link href="/app/admin/configuration">
              <AdminGhostButton>Configuration</AdminGhostButton>
            </Link>
          </div>
        </AdminCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard title="Recent activity" subtitle="Audit log">
          <ul className="max-h-64 space-y-2 overflow-y-auto">
            {data.recentActivity.length === 0 ? (
              <li className="text-sm text-zinc-500">No audit events yet.</li>
            ) : (
              data.recentActivity.map((a) => (
                <li key={a.id} className="rounded-lg border border-white/[0.05] px-3 py-2 text-sm">
                  <p className="text-zinc-200">{a.action.replace(/\./g, " · ")}</p>
                  <p className="font-mono text-[10px] text-zinc-600">
                    {new Date(a.created_at).toLocaleString()}
                    {a.entity_type ? ` · ${a.entity_type}` : ""}
                  </p>
                </li>
              ))
            )}
          </ul>
        </AdminCard>

        <AdminCard title="Upcoming meetings">
          <ul className="space-y-2">
            {data.upcomingMeetings.length === 0 ? (
              <li className="text-sm text-zinc-500">No scheduled meetings.</li>
            ) : (
              data.upcomingMeetings.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.05] px-3 py-2"
                >
                  <div>
                    <p className="text-sm text-zinc-200">{m.title}</p>
                    <p className="font-mono text-[10px] text-zinc-600">
                      {new Date(m.scheduled_start).toLocaleString()}
                    </p>
                  </div>
                  <AdminBadge variant="gold">{m.status}</AdminBadge>
                </li>
              ))
            )}
          </ul>
          <Link href="/app/admin/meetings" className="mt-3 inline-block">
            <AdminGhostButton>Manage meetings</AdminGhostButton>
          </Link>
        </AdminCard>
      </div>
    </div>
  );
}

function RevenueBar({ height }: { height: number }) {
  return (
    <div
      className="w-full max-w-[48px] rounded-t-md bg-gradient-to-t from-[var(--am-gold)]/30 to-[var(--am-gold)]"
      style={{ height: `${Math.max(4, height)}%` }}
    />
  );
}