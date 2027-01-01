"use client";

import { useEffect, useState } from "react";
import {
  AdminCard,
  AdminPageHeader,
  AdminPrimaryButton,
  AdminTabs,
  adminInput,
} from "@/components/admin/admin-ui";

type Plan = {
  id: string;
  initiation_fee_ngn: number | null;
  monthly_fee_ngn: number | null;
  initiation_fee_usd: number | null;
  monthly_fee_usd: number | null;
  duration_days: number;
};

type Billing = {
  grace_period_days: number;
  opay_account_name: string;
  opay_account_number: string;
  crypto_enabled: boolean;
  crypto_asset: string | null;
  crypto_network: string | null;
  crypto_address: string | null;
};

export function AdminConfigView() {
  const [tab, setTab] = useState("membership");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [billing, setBilling] = useState<Billing | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/admin/config")
      .then((r) => r.json())
      .then((d: { plan: Plan; billing: Billing }) => {
        setPlan(d.plan);
        setBilling(d.billing);
      });
  }, []);

  async function save() {
    setMsg(null);
    const res = await fetch("/api/admin/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: plan ?? undefined, billing: billing ?? undefined }),
    });
    setMsg(res.ok ? "Saved." : "Save failed.");
  }

  if (!plan || !billing) {
    return <p className="text-sm text-zinc-500">Loading configuration…</p>;
  }

  const tabs = [
    { id: "membership", label: "Membership" },
    { id: "payments", label: "Payments" },
    { id: "organisation", label: "Organisation" },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Configuration"
        description="House membership fees, OPay instructions, and platform policies."
        action={<AdminPrimaryButton onClick={() => void save()}>Save changes</AdminPrimaryButton>}
      />
      {msg ? <p className="text-sm text-emerald-400">{msg}</p> : null}
      <AdminTabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "membership" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <AdminCard title="Fees (NGN)">
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-zinc-600">Initiation</span>
              <input
                type="number"
                className={adminInput}
                value={plan.initiation_fee_ngn ?? ""}
                onChange={(e) =>
                  setPlan({ ...plan, initiation_fee_ngn: Number(e.target.value) || null })
                }
              />
            </label>
            <label className="mt-3 block space-y-1">
              <span className="font-mono text-[10px] uppercase text-zinc-600">Monthly</span>
              <input
                type="number"
                className={adminInput}
                value={plan.monthly_fee_ngn ?? ""}
                onChange={(e) =>
                  setPlan({ ...plan, monthly_fee_ngn: Number(e.target.value) || null })
                }
              />
            </label>
            <label className="mt-3 block space-y-1">
              <span className="font-mono text-[10px] uppercase text-zinc-600">Duration (days)</span>
              <input
                type="number"
                className={adminInput}
                value={plan.duration_days}
                onChange={(e) => setPlan({ ...plan, duration_days: Number(e.target.value) || 30 })}
              />
            </label>
          </AdminCard>
          <AdminCard title="Fees (USD crypto)" subtitle="When crypto is enabled">
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-zinc-600">Initiation USD</span>
              <input
                type="number"
                className={adminInput}
                value={plan.initiation_fee_usd ?? ""}
                onChange={(e) =>
                  setPlan({ ...plan, initiation_fee_usd: Number(e.target.value) || null })
                }
              />
            </label>
            <label className="mt-3 block space-y-1">
              <span className="font-mono text-[10px] uppercase text-zinc-600">Monthly USD</span>
              <input
                type="number"
                className={adminInput}
                value={plan.monthly_fee_usd ?? ""}
                onChange={(e) =>
                  setPlan({ ...plan, monthly_fee_usd: Number(e.target.value) || null })
                }
              />
            </label>
          </AdminCard>
        </div>
      ) : null}

      {tab === "payments" ? (
        <AdminCard title="OPay & crypto">
          <PaymentFields billing={billing} setBilling={setBilling} />
        </AdminCard>
      ) : null}

      {tab === "organisation" ? (
        <AdminCard title="Grace & policies">
          <label className="block max-w-xs space-y-1">
            <span className="font-mono text-[10px] uppercase text-zinc-600">Grace period (days)</span>
            <input
              type="number"
              className={adminInput}
              value={billing.grace_period_days}
              onChange={(e) =>
                setBilling({ ...billing, grace_period_days: Number(e.target.value) || 0 })
              }
            />
          </label>
          <p className="mt-3 text-sm text-zinc-500">
            Meetings settings are managed under the Meetings section. Manual verification only — no
            automatic charges.
          </p>
        </AdminCard>
      ) : null}
    </div>
  );
}

function PaymentFields({
  billing,
  setBilling,
}: {
  billing: Billing;
  setBilling: (b: Billing) => void;
}) {
  return (
    <>
      <label className="block space-y-1">
        <span className="font-mono text-[10px] uppercase text-zinc-600">OPay account name</span>
        <input
          className={adminInput}
          value={billing.opay_account_name}
          onChange={(e) => setBilling({ ...billing, opay_account_name: e.target.value })}
        />
      </label>
      <label className="mt-3 block space-y-1">
        <span className="font-mono text-[10px] uppercase text-zinc-600">OPay number</span>
        <input
          className={adminInput}
          value={billing.opay_account_number}
          onChange={(e) => setBilling({ ...billing, opay_account_number: e.target.value })}
        />
      </label>
      <label className="mt-4 flex items-center gap-2 text-sm text-zinc-400">
        <input
          type="checkbox"
          checked={billing.crypto_enabled}
          onChange={(e) => setBilling({ ...billing, crypto_enabled: e.target.checked })}
        />
        Enable USD crypto applications
      </label>
      {billing.crypto_enabled ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <input
            className={adminInput}
            placeholder="Asset"
            value={billing.crypto_asset ?? ""}
            onChange={(e) => setBilling({ ...billing, crypto_asset: e.target.value || null })}
          />
          <input
            className={adminInput}
            placeholder="Network"
            value={billing.crypto_network ?? ""}
            onChange={(e) => setBilling({ ...billing, crypto_network: e.target.value || null })}
          />
          <input
            className={adminInput}
            placeholder="Address"
            value={billing.crypto_address ?? ""}
            onChange={(e) => setBilling({ ...billing, crypto_address: e.target.value || null })}
          />
        </div>
      ) : null}
    </>
  );
}