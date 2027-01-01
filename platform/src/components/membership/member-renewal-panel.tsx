"use client";

import { useState } from "react";

const OPAY = { name: "Bilal Muhammad Iliyas", number: "8154737749" };

export function MemberRenewalPanel({ monthlyNgn }: { monthlyNgn: number }) {
  const [invoiceRef, setInvoiceRef] = useState("");
  const [amount, setAmount] = useState(monthlyNgn);
  const [step, setStep] = useState<"idle" | "pay" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function startRenewal() {
    setErr(null);
    setLoading(true);
    const res = await fetch("/api/membership/renewal", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setErr(data.error ?? "Could not start renewal");
      return;
    }
    setInvoiceRef(data.invoiceReference);
    setAmount(data.amount ?? monthlyNgn);
    setStep("pay");
  }

  async function submitPayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    const fd = new FormData(e.currentTarget);
    const receipt = fd.get("receipt");
    if (!(receipt instanceof File) || receipt.size === 0) {
      setErr("Upload your OPay receipt screenshot");
      return;
    }
    const paymentDate = String(fd.get("paymentDate") ?? "");
    const idempotencyKey = `renewal-${invoiceRef}-${paymentDate}`.slice(0, 64);
    fd.set("invoiceReference", invoiceRef);
    fd.set("idempotencyKey", idempotencyKey);
    setLoading(true);
    const res = await fetch("/api/membership/submit-payment", { method: "POST", body: fd });
    setLoading(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Submission failed");
      return;
    }
    setStep("done");
  }

  if (step === "done") {
    return <RenewalDone invoiceRef={invoiceRef} />;
  }

  if (step === "pay") {
    return (
      <RenewalPayForm
        invoiceRef={invoiceRef}
        amount={amount}
        err={err}
        loading={loading}
        onSubmit={(e) => void submitPayment(e)}
      />
    );
  }

  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Standing renewal</p>
      <p className="mt-2 text-sm text-zinc-300">
        Monthly dues <strong className="text-zinc-100">₦{monthlyNgn.toLocaleString()}</strong> via OPay.
        Founder approves before your desk renewal date moves.
      </p>
      {err ? <p className="mt-2 text-sm text-rose-400">{err}</p> : null}
      <button
        type="button"
        disabled={loading}
        onClick={() => void startRenewal()}
        className="mt-4 rounded-full border border-[#c5a15b]/40 bg-[#c5a15b]/15 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-[#c5a15b] hover:bg-[#c5a15b]/22 disabled:opacity-50"
      >
        {loading ? "Preparing invoice…" : "Request renewal invoice"}
      </button>
    </div>
  );
}

function RenewalDone({ invoiceRef }: { invoiceRef: string }) {
  return (
    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
      <p className="font-mono text-[10px] uppercase text-emerald-400">Renewal evidence submitted</p>
      <p className="mt-2 text-sm text-zinc-400">
        Invoice <strong className="text-zinc-200">{invoiceRef}</strong> · pending Founder verification.
      </p>
    </div>
  );
}

function RenewalPayForm({
  invoiceRef,
  amount,
  err,
  loading,
  onSubmit,
}: {
  invoiceRef: string;
  amount: number;
  err: string | null;
  loading: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="space-y-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
      <div>
        <p className="font-mono text-[10px] uppercase text-zinc-500">Renewal invoice</p>
        <p className="mt-1 text-xl font-medium tabular-nums">₦{amount.toLocaleString()}</p>
        <p className="font-mono text-[10px] text-zinc-600">{invoiceRef}</p>
      </div>
      <div className="text-sm text-zinc-400">
        <p>{OPAY.name}</p>
        <p className="font-mono text-lg text-zinc-100">{OPAY.number}</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-3">
        <input
          name="senderName"
          placeholder="Sender name (as on OPay)"
          required
          className="w-full rounded-lg border border-white/[0.08] bg-black/30 px-3 py-2 text-sm"
        />
        <input
          name="paymentDate"
          type="date"
          required
          className="w-full rounded-lg border border-white/[0.08] bg-black/30 px-3 py-2 text-sm"
        />
        <input
          name="receipt"
          type="file"
          accept="image/*"
          capture="environment"
          required
          className="w-full rounded-lg border border-dashed border-white/[0.12] bg-black/30 px-3 py-2 text-sm"
        />
        <p className="font-mono text-[9px] text-zinc-600">Amount locked at ₦{amount.toLocaleString()}.</p>
        {err ? <p className="text-sm text-rose-400">{err}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#c5a15b]/20 py-2.5 font-mono text-[10px] uppercase tracking-wider text-[#c5a15b] disabled:opacity-50"
        >
          {loading ? "Uploading…" : "Submit renewal payment"}
        </button>
      </form>
    </div>
  );
}