"use client";

import { useEffect, useState } from "react";

type Wallet = {
  id: string;
  label: string;
  pubkey: string;
  monitoring_paused: boolean;
  last_sync_at: string | null;
  is_primary?: boolean;
};

export function WalletSettingsPanel() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [label, setLabel] = useState("");
  const [pubkey, setPubkey] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/settings/wallets");
    if (res.ok) {
      const data = (await res.json()) as { wallets: Wallet[] };
      setWallets(data.wallets);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/settings/wallets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, pubkey: pubkey.trim(), primary: wallets.length === 0 }),
    });
    if (!res.ok) {
      setErr((await res.json().catch(() => ({}))).error ?? "Failed");
      return;
    }
    setLabel("");
    setPubkey("");
    void load();
  }

  async function setPrimary(id: string) {
    setBusyId(id);
    await fetch("/api/settings/wallets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ walletId: id, primary: true }),
    });
    setBusyId(null);
    void load();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-500">
        Register one or more <strong className="text-zinc-300">public watch addresses</strong>. The desk
        wallet page reads balances from here — you never need to connect a browser wallet outside Settings
        unless you choose to paste an address manually.
      </p>
      <ul className="space-y-2">
        {wallets.length === 0 ? (
          <li className="text-sm text-zinc-500">No wallets registered yet.</li>
        ) : (
          wallets.map((w) => (
            <li
              key={w.id}
              className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-zinc-200">
                    {w.label}
                    {w.is_primary ? (
                      <span className="ml-2 font-mono text-[9px] uppercase text-emerald-400">Desk primary</span>
                    ) : null}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-zinc-500">{w.pubkey}</p>
                </div>
                {!w.is_primary ? (
                  <button
                    type="button"
                    disabled={busyId === w.id}
                    onClick={() => void setPrimary(w.id)}
                    className="rounded-full border border-white/[0.1] px-2 py-1 font-mono text-[9px] uppercase text-zinc-400 hover:text-zinc-200"
                  >
                    Use on desk
                  </button>
                ) : null}
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase text-zinc-600">
                {w.monitoring_paused ? "Monitoring paused" : "Monitoring active"} · Last sync{" "}
                {w.last_sync_at ? new Date(w.last_sync_at).toLocaleString() : "—"}
              </p>
            </li>
          ))
        )}
      </ul>
      <form onSubmit={(e) => void add(e)} className="space-y-3 border-t border-white/[0.06] pt-4">
        <p className="font-mono text-[10px] uppercase text-zinc-500">Add watch address</p>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Label (e.g. Main trading)"
          className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm"
          required
        />
        <input
          value={pubkey}
          onChange={(e) => setPubkey(e.target.value)}
          placeholder="Solana public address"
          className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 font-mono text-sm"
          required
        />
        {err ? <p className="text-sm text-rose-400">{err}</p> : null}
        <button
          type="submit"
          className="rounded-full border border-[var(--desk-accent-border)] px-4 py-2 font-mono text-[10px] uppercase text-[var(--desk-accent-text)]"
        >
          Register
        </button>
      </form>
    </div>
  );
}