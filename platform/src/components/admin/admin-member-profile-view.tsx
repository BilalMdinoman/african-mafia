"use client";

import { useEffect, useState } from "react";
import {
  AdminBackLink,
  AdminBadge,
  AdminCard,
  AdminPageHeader,
  AdminTabs,
  AdminTable,
} from "@/components/admin/admin-ui";

type ProfileData = {
  profile: {
    id: string;
    display_name: string | null;
    role: string;
    standing: string;
    membership_number: string | null;
    membership_started_at: string | null;
    contact_phone: string | null;
  };
  email: string | null;
  subscriptions: { status: string; starts_at: string; expires_at: string }[];
  invoices: { invoice_reference: string; invoice_type: string; amount: number; currency: string; status: string }[];
  payments: { amount: number; currency: string; verified_at: string }[];
  wallets: { label: string; pubkey: string; is_primary: boolean }[];
  activity: { action: string; created_at: string }[];
};

export function AdminMemberProfileView({ memberId }: { memberId: string }) {
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState<ProfileData | null>(null);

  useEffect(() => {
    void fetch(`/api/admin/members/${memberId}`)
      .then((r) => r.json())
      .then(setData);
  }, [memberId]);

  if (!data) {
    return <p className="text-sm text-zinc-500">Loading member…</p>;
  }

  const sub = data.subscriptions[0];
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "payments", label: "Payments" },
    { id: "activity", label: "Activity" },
    { id: "settings", label: "Account" },
  ];

  return (
    <div className="space-y-5">
      <AdminBackLink href="/app/admin/members">← Back to members</AdminBackLink>
      <AdminPageHeader
        title={data.profile.display_name ?? "Member"}
        description={data.email ?? undefined}
      />

      <MemberHero profile={data.profile} sub={sub} />

      <AdminTabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "overview" && sub ? (
        <AdminCard title="Membership">
          <p className="text-sm text-zinc-400">
            {sub.status} · Joined{" "}
            {data.profile.membership_started_at
              ? new Date(data.profile.membership_started_at).toLocaleDateString()
              : "—"}{" "}
            · Expires {new Date(sub.expires_at).toLocaleDateString()}
          </p>
          <DaysRemaining expires={sub.expires_at} />
        </AdminCard>
      ) : null}

      {tab === "payments" ? (
        <AdminCard>
          <AdminTable columns={["Invoice", "Type", "Amount", "Status"]}>
            {data.invoices.map((inv, i) => (
              <tr key={`${inv.invoice_reference}-${i}`}>
                <td className="px-3 py-2 font-mono text-[11px]">{inv.invoice_reference}</td>
                <td className="px-3 py-2">{inv.invoice_type}</td>
                <td className="px-3 py-2">
                  {inv.currency} {Number(inv.amount).toLocaleString()}
                </td>
                <td className="px-3 py-2">
                  <AdminBadge variant={inv.status === "paid" ? "success" : "gold"}>
                    {inv.status}
                  </AdminBadge>
                </td>
              </tr>
            ))}
          </AdminTable>
        </AdminCard>
      ) : null}

      {tab === "activity" ? (
        <AdminCard>
          <ul className="space-y-2">
            {data.activity.length === 0 ? (
              <li className="text-sm text-zinc-500">No audit events.</li>
            ) : (
              data.activity.map((a, i) => (
                <li key={i} className="text-sm text-zinc-400">
                  {a.action} · {new Date(a.created_at).toLocaleString()}
                </li>
              ))
            )}
          </ul>
        </AdminCard>
      ) : null}

      {tab === "settings" ? (
        <AdminCard title="Registered wallets">
          <ul className="space-y-2">
            {data.wallets.length === 0 ? (
              <li className="text-sm text-zinc-500">No watch addresses.</li>
            ) : (
              data.wallets.map((w) => (
                <li key={w.pubkey} className="rounded-lg border border-white/[0.06] px-3 py-2">
                  <p className="text-zinc-200">{w.label}</p>
                  <p className="font-mono text-[11px] text-zinc-500">{w.pubkey}</p>
                </li>
              ))
            )}
          </ul>
        </AdminCard>
      ) : null}
    </div>
  );
}

function MemberHero({
  profile,
  sub,
}: {
  profile: ProfileData["profile"];
  sub: ProfileData["subscriptions"][0] | undefined;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <MemberAvatar name={profile.display_name ?? "?"} />
      <div>
        <AdminBadge variant={profile.standing === "cleared" ? "success" : "neutral"}>
          {profile.standing}
        </AdminBadge>
        <p className="mt-2 font-mono text-[11px] text-zinc-500">
          {profile.membership_number ?? profile.id.slice(0, 8)}
        </p>
        {sub ? (
          <p className="text-xs text-zinc-600">Subscription · {sub.status}</p>
        ) : null}
      </div>
    </div>
  );
}

function MemberAvatar({ name }: { name: string }) {
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-zinc-700 to-zinc-900 font-mono text-lg text-[var(--am-gold)] ring-1 ring-white/10">
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
}

function DaysRemaining({ expires }: { expires: string }) {
  const days = Math.max(0, Math.ceil((new Date(expires).getTime() - Date.now()) / 86400000));
  const pct = Math.min(100, (days / 30) * 100);
  return (
    <div className="mt-4">
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full bg-emerald-500/80" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 font-mono text-[10px] text-zinc-600">{days} days remaining</p>
    </div>
  );
}