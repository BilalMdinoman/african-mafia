"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdminBadge,
  AdminCard,
  AdminGhostButton,
  AdminPageHeader,
  AdminPrimaryButton,
  AdminStat,
  AdminTabs,
  AdminTable,
} from "@/components/admin/admin-ui";

type Submission = {
  id: string;
  amount: number;
  status: string;
  sender_name: string | null;
  transaction_reference: string | null;
  submitted_at: string;
  invoices: {
    invoice_reference: string;
    currency: string;
    invoice_type: string;
    membership_applications: {
      full_name: string;
      email: string;
    } | null;
  } | null;
};

type Invoice = {
  id: string;
  invoice_reference: string;
  invoice_type: string;
  amount: number;
  currency: string;
  status: string;
  issued_at: string;
};

export function AdminPaymentsView() {
  const [tab, setTab] = useState("pending");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [revenue, setRevenue] = useState({ totalNgn: 0, totalUsd: 0, paymentCount: 0 });
  const [pendingCount, setPendingCount] = useState(0);

  const load = useCallback(() => {
    const filter =
      tab === "invoices"
        ? "invoices"
        : tab === "revenue"
          ? "revenue"
          : tab === "pending"
            ? "pending"
            : tab;
    void fetch(`/api/admin/payments?filter=${filter}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Load failed");
        return r.json();
      })
      .then((d: {
        submissions: Submission[];
        invoices: Invoice[];
        revenue: typeof revenue;
        counts: { pending: number };
      }) => {
        setSubs(d.submissions ?? []);
        setInvoices(d.invoices ?? []);
        setRevenue(d.revenue);
        setPendingCount(d.counts?.pending ?? 0);
      })
      .catch(() => undefined);
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function approve(id: string) {
    setInviteLink(null);
    const res = await fetch("/api/admin/payments/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submissionId: id }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error ?? "Approve failed");
      return;
    }
    if (data.invitationUrl) setInviteLink(data.invitationUrl);
    load();
  }

  async function reject(id: string) {
    const reason = window.prompt("Rejection reason (audit log):");
    if (!reason) return;
    const res = await fetch("/api/admin/payments/reject", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submissionId: id, reason }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error ?? "Reject failed");
      return;
    }
    load();
  }

  const tabs = [
    { id: "pending", label: "Pending", count: pendingCount },
    { id: "approved", label: "Approved" },
    { id: "rejected", label: "Rejected" },
    { id: "invoices", label: "Invoices" },
    { id: "revenue", label: "Revenue" },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Payments"
        description="Verify receipts, approve activations and renewals, track invoices."
      />

      <AdminTabs tabs={tabs} active={tab} onChange={setTab} />

      {inviteLink ? (
        <AdminCard title="Activation link">
          <p className="break-all font-mono text-xs text-zinc-300">{inviteLink}</p>
          <button
            type="button"
            className="mt-2 font-mono text-[10px] uppercase text-[var(--am-gold)]"
            onClick={() => void navigator.clipboard.writeText(inviteLink)}
          >
            Copy link
          </button>
        </AdminCard>
      ) : null}

      {tab === "revenue" ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <AdminStat label="Verified payments" value={revenue.paymentCount} tone="gold" />
          <AdminStat label="Total NGN" value={`₦${revenue.totalNgn.toLocaleString()}`} />
          <AdminStat label="Total USD" value={`$${revenue.totalUsd.toLocaleString()}`} />
        </div>
      ) : null}

      {tab === "invoices" ? (
        <AdminCard>
          <AdminTable columns={["Reference", "Type", "Amount", "Status", "Issued"]}>
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="px-3 py-2.5 font-mono text-[11px]">{inv.invoice_reference}</td>
                <td className="px-3 py-2.5 text-zinc-400">{inv.invoice_type}</td>
                <td className="px-3 py-2.5 tabular-nums text-zinc-200">
                  {inv.currency} {Number(inv.amount).toLocaleString()}
                </td>
                <td className="px-3 py-2.5">
                  <AdminBadge variant={inv.status === "paid" ? "success" : "gold"}>
                    {inv.status}
                  </AdminBadge>
                </td>
                <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-500">
                  {new Date(inv.issued_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </AdminTable>
        </AdminCard>
      ) : (
        <AdminCard>
          <AdminTable columns={["Member", "Amount", "Reference", "Status", "Actions"]}>
            {subs.map((s) => {
              const app = s.invoices?.membership_applications;
              return (
                <tr key={s.id}>
                  <td className="px-3 py-2.5">
                    <p className="text-zinc-200">{app?.full_name ?? s.sender_name ?? "—"}</p>
                    <p className="text-xs text-zinc-500">{app?.email}</p>
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">
                    {s.invoices?.currency} {s.amount}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-500">
                    {s.transaction_reference ?? "—"}
                  </td>
                  <td className="px-3 py-2.5">
                    <AdminBadge variant="gold">{s.status.replace(/_/g, " ")}</AdminBadge>
                  </td>
                  <td className="px-3 py-2.5">
                    {tab === "pending" ? (
                      <div className="flex flex-wrap gap-1">
                        <AdminPrimaryButton onClick={() => void approve(s.id)}>Verify</AdminPrimaryButton>
                        <AdminGhostButton onClick={() => void reject(s.id)}>Reject</AdminGhostButton>
                      </div>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </AdminTable>
        </AdminCard>
      )}
    </div>
  );
}