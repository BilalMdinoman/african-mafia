"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/auth-errors";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmed = email.trim();
    if (!trimmed || !password) {
      setError("Enter your email and password.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmed,
        password,
      });
      if (signInError) {
        setError(friendlyAuthError(signInError));
        return;
      }

      const next =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/app";
      router.replace(next);
      router.refresh();
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? { message: err.message } : null));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="font-mono text-[10px] uppercase tracking-wider text-am-meta">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 w-full rounded border border-am-hairline bg-am-surface px-3 py-2 text-sm text-am-ink outline-none focus:border-am-gold/60"
          placeholder="cleared member email"
          required
        />
      </div>
      <div>
        <label htmlFor="password" className="font-mono text-[10px] uppercase tracking-wider text-am-meta">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 w-full rounded border border-am-hairline bg-am-surface px-3 py-2 text-sm text-am-ink outline-none focus:border-am-gold/60"
          required
        />
      </div>
      {error ? (
        <p className="text-sm text-am-risk" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded border border-am-gold/50 bg-am-elevated py-2.5 font-mono text-[11px] tracking-wider text-am-ink hover:border-am-gold disabled:opacity-50"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <p className="font-mono text-[10px] leading-relaxed text-am-meta">
        No public signup. Accounts are issued after clearance review.
      </p>
    </form>
  );
}