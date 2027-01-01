"use client";

import { useState } from "react";

const OPAY = { name: "Bilal Muhammad Iliyas", number: "8154737749" };
const INITIATION_NGN = 10_000;
const fieldClass =
  "w-full rounded-lg border border-[#1e252e] bg-[#090b0e] px-3.5 py-2.5 text-sm text-[#e5e7eb] outline-none placeholder:text-[#5c6370] focus:border-[#c5a15b]/55";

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
    const locked =
      payCurrency === "NGN" ? INITIATION_NGN : typeof data.amount === "number" ? data.amount : 0;
    setAmount(locked);
    setCurrency(data.currency);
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
    const idempotencyKey = `${ref}-${paymentDate}-${receipt.name}`.slice(0, 64);
    fd.set("applicationReference", ref);
    fd.set("accessToken", token);
    fd.set("idempotencyKey", idempotencyKey);
    const res = await fetch("/api/membership/submit-payment", {
      method: "POST",
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr((data as { error?: string }).error ?? "Submission failed");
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
          <input name="senderName" placeholder="Sender name (as on OPay)" required className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
          <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Payment date
            <input name="paymentDate" type="date" required className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm" />
          </label>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Receipt photo (screenshot)
            <input
              name="receipt"
              type="file"
              accept="image/*"
              capture="environment"
              required
              className="mt-1 w-full rounded-xl border border-dashed border-white/[0.12] bg-white/[0.03] px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-[#c5a15b]/20 file:px-2 file:py-1 file:font-mono file:text-[10px] file:uppercase file:text-[#c5a15b]"
            />
          </label>
          <p className="font-mono text-[10px] text-zinc-600">
            Amount locked at ₦{INITIATION_NGN.toLocaleString()} — no need to re-type it.
          </p>
          {err ? <p className="text-sm text-rose-400">{err}</p> : null}
          <button type="submit" className="w-full rounded-full bg-[#c5a15b]/20 py-3 font-mono text-[10px] uppercase tracking-wider text-[#c5a15b]">
            Submit payment evidence
          </button>
        </form>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void submitApplication(e)} className="space-y-4">
      <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" required className={fieldClass} />
      <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Email" required className={fieldClass} />
      <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Contact (phone / Telegram)" className={fieldClass} />
      <label className="block font-mono text-[10px] uppercase tracking-wider text-[#9299a3]">
        Payment currency
        <select value={payCurrency} onChange={(e) => setPayCurrency(e.target.value as "NGN" | "USD")} className={`mt-2 ${fieldClass}`}>
          <option value="NGN">NGN — OPay</option>
          <option value="USD">USD — Crypto (if enabled)</option>
        </select>
      </label>
      {err ? <p className="text-sm text-rose-400">{err}</p> : null}
      <button
        type="submit"
        className="w-full rounded-lg border border-[#c5a15b]/45 bg-[#c5a15b]/10 py-3 font-mono text-[11px] tracking-[0.14em] text-[#e5e7eb] hover:border-[#c5a15b] hover:bg-[#c5a15b]/15"
      >
        Continue to payment
      </button>
    </form>
  );
}