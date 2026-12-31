"use client";

import { useCallback, useEffect, useState } from "react";

type AppRow = {
  application_reference: string;
  full_name: string;
  email: string;
  status: string;
  currency: string;
  created_at: string;
};

type SubmissionRow = {
  id: string;
  amount: number;
  status: string;
  sender_name: string | null;
  transaction_reference: string | null;
  submitted_at: string;
  invoices: {
    invoice_reference: string;
    currency: string;
    membership_applications: {
      application_reference: string;
      full_name: string;
      email: string;
    } | null;
  } | null;
};

export function AdminFounderPanel() {
  const [apps, setApps] = useState<AppRow[]>([]);
  const [subs, setSubs] = useState<SubmissionRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const load = useCallback(() => {
    void fetch("/api/admin/applications")
      .then(async (res) => {
        if (res.status === 403) throw new Error("Forbidden");
        if (!res.ok) throw new Error("Applications load failed");
        const data = (await res.json()) as { applications: AppRow[] };
        setApps(data.applications);
      })
      .catch((e: Error) => setErr(e.message));

    void fetch("/api/admin/payment-submissions")
      .then(async (res) => {
        if (res.status === 403) return;
        if (!res.ok) return;
        const data = (await res.json()) as { submissions: SubmissionRow[] };
        setSubs(data.submissions);
      });
  }, []);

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
    const reason = window.prompt("Rejection reason for audit log:");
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

  return (
    <div className="space-y-8">
      {inviteLink ? (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm">
          <p className="font-mono text-[10px] uppercase text-emerald-300">Activation link (send to applicant)</p>
          <p className="mt-2 break-all font-mono text-xs text-zinc-200">{inviteLink}</p>
          <button
            type="button"
            className="mt-2 font-mono text-[10px] uppercase text-emerald-400"
            onClick={() => void navigator.clipboard.writeText(inviteLink)}
          >
            Copy link
          </button>
        </div>
      ) : null}

      <section>
        <h2 className="font-mono text-xs uppercase tracking-wider text-zinc-400">Pending payment review</h2>
        {err ? <p className="mt-2 text-sm text-rose-400">{err}</p> : null}
        <ul className="mt-3 space-y-3">
          {subs.length === 0 ? (
            <li className="text-sm text-zinc-500">No pending submissions.</li>
          ) : (
            subs.map((s) => {
              const app = s.invoices?.membership_applications;
              return (
                <li key={s.id} className="rounded-xl border border-white/[0.08] p-4 text-sm">
                  <p className="font-medium text-zinc-200">
                    {app?.full_name ?? "—"}{" "}
                    <span className="text-zinc-500">{s.invoices?.currency} {s.amount}</span>
                  </p>
                  <p className="mt-1 text-zinc-500">
                    {app?.email} · Ref {s.transaction_reference ?? "—"} · {app?.application_reference}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void approve(s.id)}
                      className="rounded-full border border-emerald-400/40 px-3 py-1 font-mono text-[10px] uppercase text-emerald-300"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void reject(s.id)}
                      className="rounded-full border border-rose-400/40 px-3 py-1 font-mono text-[10px] uppercase text-rose-300"
                    >
                      Reject
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </section>

      <section>
        <h2 className="font-mono text-xs uppercase tracking-wider text-zinc-400">All applications</h2>
        <ul className="mt-3 space-y-2">
          {apps.map((a) => (
            <li key={a.application_reference} className="rounded-xl border border-white/[0.08] px-4 py-3 text-sm">
              <p className="font-medium text-zinc-200">{a.full_name}</p>
              <p className="text-zinc-500">
                {a.email} · {a.application_reference} · {a.status.replace(/_/g, " ")}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}