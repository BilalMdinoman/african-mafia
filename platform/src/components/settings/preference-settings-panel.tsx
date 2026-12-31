"use client";

import { useState } from "react";

const CURRENCY_KEY = "am-bagman-currency";
const SCOPE_KEY = "am-bagman-scope-default";
const TZ_KEY = "am-timezone";

export function PreferenceSettingsPanel() {
  const [currency, setCurrency] = useState<"NGN" | "USD">(() => {
    if (typeof window === "undefined") return "NGN";
    const s = localStorage.getItem(CURRENCY_KEY);
    return s === "USD" ? "USD" : "NGN";
  });
  const [scope, setScope] = useState<"organisation" | "personal">(() => {
    if (typeof window === "undefined") return "organisation";
    const s = localStorage.getItem(SCOPE_KEY);
    return s === "personal" ? "personal" : "organisation";
  });
  const [timezone, setTimezone] = useState(() => {
    if (typeof window === "undefined") return "Africa/Lagos";
    return localStorage.getItem(TZ_KEY) ?? "Africa/Lagos";
  });

  function save() {
    localStorage.setItem(CURRENCY_KEY, currency);
    localStorage.setItem(SCOPE_KEY, scope);
    localStorage.setItem(TZ_KEY, timezone);
    void fetch("/api/settings/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currency, scope, timezone }),
    });
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="font-mono text-[10px] uppercase text-zinc-500">Default currency</span>
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value as "NGN" | "USD")}
          className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm"
        >
          <option value="NGN">NGN (₦)</option>
          <option value="USD">USD ($)</option>
        </select>
      </label>
      <label className="block">
        <span className="font-mono text-[10px] uppercase text-zinc-500">Default Bagman view</span>
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as "organisation" | "personal")}
          className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm"
        >
          <option value="organisation">Organisation</option>
          <option value="personal">Personal</option>
        </select>
      </label>
      <label className="block">
        <span className="font-mono text-[10px] uppercase text-zinc-500">Time zone</span>
        <input
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm"
        />
      </label>
      <button
        type="button"
        onClick={save}
        className="rounded-full border border-[var(--desk-accent-border)] px-4 py-2 font-mono text-[10px] uppercase text-[var(--desk-accent-text)]"
      >
        Save preferences
      </button>
    </div>
  );
}