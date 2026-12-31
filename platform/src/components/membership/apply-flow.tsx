"use client";

import { useState } from "react";

const OPAY = { name: "Bilal Muhammad Iliyas", number: "8154737749" };

export function MembershipApplyFlow() {
  const [step, setStep] = useState<"form" | "pay" | "done">("form");
  const [ref, setRef] = useState("");
  const [token, setToken] = useState("");
  const [amount, setAmount] = useState(0);
  const [currency, setCurrency] = useState("NGN");
  const [err, setErr] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [contact, setContact] = useState("");
  const [payCurrency, setPayCurrency] = useState<"NGN" | "USD">("NGN");

  async function submitApplication(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/membership/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        email,
        contact,
        currency: payCurrency,
        paymentMethod: payCurrency === "NGN" ? "opay_ngn" : "crypto_usd",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Application failed");
      return;
    }
    setRef(data.applicationReference);
    setToken(data.accessToken);
    setAmount(data.amount);
    setCurrency(data.currency);
    setStep("pay");
  }

  async function submitPayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/membership/submit-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationReference: ref,
        accessToken: token,
        senderName: fd.get("senderName"),
        transactionReference: fd.get("txRef"),
        amount: Number(fd.get("amount")),
        paymentDate: fd.get("paymentDate"),
        idempotencyKey: `${ref}-${fd.get("txRef")}-${amount}`,
      }),
    });
    if (!res.ok) {
      setErr((await res.json().catch(() => ({}))).error ?? "Submission failed");
      return;
    }
    setStep("done");
  }

  if (step === "done") {
    return (
      <div className="mt-8 rounded-2xl border border-white/[0.08] p-6">
        <p className="font-mono text-[10px] uppercase text-emerald-400">Payment submitted</p>
        <p className="mt-2 text-sm text-zinc-400">
          Ref <strong className="text-zinc-200">{ref}</strong> · Status:{" "}
          <span className="uppercase">pending verification</span>
        </p>
        <p className="mt-4 text-sm text-zinc-500">
          The Founder will verify your transfer before an activation invitation is sent. Do not create
          a login until you receive email instructions.
        </p>
      </div>
    );
  }

  if (step === "pay") {
    return (
      <div className="mt-8 space-y-6">
        <div className="rounded-2xl border border-[#c5a15b]/30 bg-[#c5a15b]/5 p-4">
          <p className="font-mono text-[10px] uppercase text-zinc-500">Invoice</p>
          <p className="mt-1 text-xl font-medium tabular-nums">
            {currency === "NGN" ? "₦" : "$"}
            {amount.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[10px] text-zinc-500">Ref {ref}</p>
        </div>
        {currency === "NGN" ? (
          <div className="rounded-xl border border-white/[0.08] p-4 text-sm">
            <p className="font-medium">OPay transfer</p>
            <p className="mt-2 text-zinc-400">{OPAY.name}</p>
            <p className="font-mono text-lg text-zinc-100">{OPAY.number}</p>
            <button
              type="button"
              className="mt-2 font-mono text-[10px] uppercase text-[#c5a15b]"
              onClick={() => void navigator.clipboard.writeText(OPAY.number)}
            >
              Copy account number
            </button>
          </div>
        ) : (
          <p className="text-sm text-zinc-500">Cryptocurrency payments are unavailable until configured.</p>
        )}
        <form onSubmit={(e) => void submitPayment(e)} className="space-y-3">
          <input name="senderName" placeholder="Sender name" required className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
          <input name="txRef" placeholder="Payment / transaction reference" required className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
          <input name="amount" type="number" defaultValue={amount} required className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
          <input name="paymentDate" type="date" className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
          {err ? <p className="text-sm text-rose-400">{err}</p> : null}
          <button type="submit" className="w-full rounded-full bg-[#c5a15b]/20 py-3 font-mono text-[10px] uppercase tracking-wider text-[#c5a15b]">
            Submit payment evidence
          </button>
        </form>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void submitApplication(e)} className="mt-8 space-y-4">
      <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" required className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
      <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Email" required className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
      <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Contact (phone / Telegram)" className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
      <label className="block text-sm text-zinc-500">
        Payment currency
        <select value={payCurrency} onChange={(e) => setPayCurrency(e.target.value as "NGN" | "USD")} className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
          <option value="NGN">NGN — OPay</option>
          <option value="USD">USD — Crypto (if enabled)</option>
        </select>
      </label>
      {err ? <p className="text-sm text-rose-400">{err}</p> : null}
      <button type="submit" className="w-full rounded-full border border-[#c5a15b]/40 py-3 font-mono text-[10px] uppercase tracking-wider text-[#c5a15b]">
        Continue to payment
      </button>
    </form>
  );
}