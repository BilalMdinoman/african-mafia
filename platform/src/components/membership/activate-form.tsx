"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ActivateAccountForm({ tokenFromUrl }: { tokenFromUrl: string }) {
  const router = useRouter();
  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/membership/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Activation failed");
      return;
    }
    setOk(true);
    setTimeout(() => router.push("/login"), 2000);
  }

  if (ok) {
    return (
      <p className="mt-8 text-sm text-emerald-400">
        Account active — redirecting to sign in…
      </p>
    );
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-4">
      <input
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="Invitation token"
        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 font-mono text-xs"
        required
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Choose password (min 8 chars)"
        minLength={8}
        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm"
        required
      />
      {err ? <p className="text-sm text-rose-400">{err}</p> : null}
      <button
        type="submit"
        className="w-full rounded-full border border-[#c5a15b]/40 py-3 font-mono text-[10px] uppercase tracking-wider text-[#c5a15b]"
      >
        Activate &amp; sign in
      </button>
    </form>
  );
}