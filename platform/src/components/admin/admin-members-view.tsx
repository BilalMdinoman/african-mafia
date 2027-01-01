"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FounderInviteBanner } from "@/components/admin/founder-invite-banner";
import { useFounderPaymentActions } from "@/components/admin/use-founder-payment-actions";
import {
  AdminBadge,
  AdminCard,
  AdminGhostButton,
  AdminPageHeader,
  AdminPrimaryButton,
  AdminTabs,
  AdminTable,
  adminInput,
} from "@/components/admin/admin-ui";

type Member = {
  id: string;
  display_name: string | null;
  email: string | null;
  role: string;
  standing: string;
  membership_number: string | null;
  membership_started_at: string | null;
  subscription: { status: string; expires_at: string } | null;
};

type Application = {
  id: string;
  application_reference: string;
  full_name: string;
  email: string;
  status: string;
  created_at: string;
};

type PendingSubmission = {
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
      id: string;
      application_reference: string;
      full_name: string;
      email: string;
      status: string;
    } | null;
  } | null;
};

const VERIFY_STATUSES = new Set([
  "pending_verification",
  "payment_submitted",
  "additional_evidence_required",
  "awaiting_payment",
]);

export function AdminMembersView() {
  const [tab, setTab] = useState("applications");
  const [appView, setAppView] = useState<"verify" | "all">("verify");
  const [q, setQ] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [pending, setPending] = useState<PendingSubmission[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    const params = q ? `?q=${encodeURIComponent(q)}` : "";
    void fetch(`/api/admin/members${params}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Load failed");
        return r.json() as Promise<{ members: Member[]; applications: Application[] }>;
      })
      .then((d) => {
        setMembers(d.members);
        setApplications(d.applications);
      })
      .catch((e: Error) => setErr(e.message));

    void fetch("/api/admin/payment-submissions")
      .then(async (r) => (r.ok ? r.json() : { submissions: [] }))
      .then((d: { submissions: PendingSubmission[] }) => {
        const initiation = (d.submissions ?? []).filter(
          (s) => s.invoices?.invoice_type === "initiation",
        );
        setPending(initiation);
      });
  }, [q]);

  const paymentActions = useFounderPaymentActions(load);

  useEffect(() => {
    load();
  }, [load]);

  async function openReceipt(submissionId: string) {
    const res = await fetch(`/api/admin/payment-submissions/${submissionId}/receipt`);
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      alert(data.error ?? "Could not load receipt");
      return;
    }
    window.open(data.url, "_blank", "noopener,noreferrer");
  }

  const filteredMembers = useMemo(() => {
    const now = Date.now();
    return members.filter((m) => {
      if (m.role === "founder") return tab === "all";
      if (tab === "all") return true;
      if (tab === "active") {
        return (
          m.standing === "cleared" &&
          (!m.subscription || new Date(m.subscription.expires_at).getTime() >= now)
        );
      }
      if (tab === "expired") {
        return (
          m.subscription &&
          m.subscription.status !== "complimentary" &&
          new Date(m.subscription.expires_at).getTime() < now
        );
      }
      if (tab === "suspended") return m.standing === "suspended";
      return false;
    });
  }, [members, tab]);

  const appsNeedingAttention = applications.filter((a) => VERIFY_STATUSES.has(a.status));

  const tabs = [
    {
      id: "applications",
      label: "Applications",
      count: pending.length > 0 ? pending.length : appsNeedingAttention.length,
    },
    { id: "all", label: "All members", count: members.length },
    { id: "active", label: "Active" },
    { id: "expired", label: "Expired" },
    { id: "suspended", label: "Suspended" },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Members"
        description="Verify newcomer receipts here, then send the activation link. Approved members appear under All members after they set a password."
      />

      <FounderInviteBanner
        inviteLink={paymentActions.inviteLink}
        onDismiss={paymentActions.clearInvite}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <AdminTabs tabs={tabs} active={tab} onChange={setTab} />
        {tab !== "applications" ? (
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, member ID"
            className={`${adminInput} sm:max-w-xs`}
          />
        ) : null}
      </div>

      {err ? <p className="text-sm text-rose-400">{err}</p> : null}

      {tab === "applications" ? (
        <div className="space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAppView("verify")}
              className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase ${
                appView === "verify"
                  ? "bg-[var(--am-gold)]/15 text-[var(--am-gold)]"
                  : "text-zinc-500"
              }`}
            >
              Needs verification ({pending.length})
            </button>
            <button
              type="button"
              onClick={() => setAppView("all")}
              className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase ${
                appView === "all" ? "bg-white/[0.06] text-zinc-200" : "text-zinc-500"
              }`}
            >
              All applications ({applications.length})
            </button>
            <Link
              href="/app/admin/payments"
              className="ml-auto font-mono text-[10px] uppercase text-zinc-500 hover:text-[var(--am-gold)]"
            >
              Renewals on Payments →
            </Link>
          </div>

          {appView === "verify" ? (
            <AdminCard
              title="New members waiting on you"
              subtitle="Check OPay receipt, then verify to issue login link"
            >
              {pending.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  No initiation payments pending. When someone applies and uploads a receipt, they
                  appear here.
                </p>
              ) : (
                <AdminTable columns={["Applicant", "Payment", "Reference", "Actions"]}>
                  {pending.map((s) => {
                    const app = s.invoices?.membership_applications;
                    return (
                      <tr key={s.id}>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-zinc-100">{app?.full_name ?? s.sender_name}</p>
                          <p className="text-xs text-zinc-500">{app?.email}</p>
                          <p className="font-mono text-[10px] text-zinc-600">
                            {app?.application_reference}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-zinc-300">
                          {s.invoices?.currency} {Number(s.amount).toLocaleString()}
                          <p className="font-mono text-[10px] text-zinc-600">
                            {new Date(s.submitted_at).toLocaleString()}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-500">
                          {s.transaction_reference ?? "—"}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            <AdminGhostButton onClick={() => void openReceipt(s.id)}>
                              Receipt
                            </AdminGhostButton>
                            <AdminPrimaryButton
                              onClick={() => void paymentActions.approve(s.id)}
                            >
                              {paymentActions.busyId === s.id ? "…" : "Verify & approve"}
                            </AdminPrimaryButton>
                            <AdminGhostButton onClick={() => void paymentActions.reject(s.id)}>
                              Reject
                            </AdminGhostButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </AdminTable>
              )}
            </AdminCard>
          ) : (
            <AdminCard title="Application history">
              <AdminTable columns={["Applicant", "Reference", "Status", "Submitted"]}>
                {applications.map((a) => (
                  <tr key={a.id} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-2.5">
                      <p className="text-zinc-200">{a.full_name}</p>
                      <p className="text-xs text-zinc-500">{a.email}</p>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-400">
                      {a.application_reference}
                    </td>
                    <td className="px-3 py-2.5">
                      <AdminBadge variant={VERIFY_STATUSES.has(a.status) ? "warn" : "gold"}>
                        {a.status.replace(/_/g, " ")}
                      </AdminBadge>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-500">
                      {new Date(a.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </AdminTable>
            </AdminCard>
          )}
        </div>
      ) : (
        <AdminCard>
          <AdminTable columns={["Member", "Standing", "Subscription", ""]}>
            {filteredMembers.map((m) => (
              <tr key={m.id} className="hover:bg-white/[0.02]">
                <td className="px-3 py-2.5">
                  <p className="text-zinc-200">{m.display_name ?? "—"}</p>
                  <p className="text-xs text-zinc-500">{m.email}</p>
                  <p className="font-mono text-[10px] text-zinc-600">{m.membership_number ?? m.role}</p>
                </td>
                <td className="px-3 py-2.5">
                  <AdminBadge
                    variant={
                      m.standing === "cleared"
                        ? "success"
                        : m.standing === "suspended"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {m.standing}
                  </AdminBadge>
                </td>
                <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-500">
                  {m.subscription
                    ? `${m.subscription.status} · ends ${new Date(m.subscription.expires_at).toLocaleDateString()}`
                    : "—"}
                </td>
                <td className="px-3 py-2.5 text-right">
                  {m.role !== "founder" ? (
                    <Link
                      href={`/app/admin/members/${m.id}`}
                      className="font-mono text-[10px] uppercase text-[var(--am-gold)]"
                    >
                      Profile
                    </Link>
                  ) : (
                    <span className="text-zinc-600">Founder</span>
                  )}
                </td>
              </tr>
            ))}
          </AdminTable>
        </AdminCard>
      )}
    </div>
  );
}