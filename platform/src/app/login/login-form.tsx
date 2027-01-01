"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/auth-errors";

const inputClass =
  "mt-2 w-full rounded-lg border border-[#1e252e] bg-[#090b0e] px-3.5 py-2.5 text-sm text-[#e5e7eb] outline-none transition-colors placeholder:text-[#5c6370] focus:border-[#c5a15b]/55";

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
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor="email" className="font-mono text-[10px] uppercase tracking-wider text-[#9299a3]">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          placeholder="member@example.com"
          required
        />
      </div>
      <div>
        <label htmlFor="password" className="font-mono text-[10px] uppercase tracking-wider text-[#9299a3]">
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
          className={inputClass}
          required
        />
      </div>
      {error ? (
        <p className="rounded-lg border border-red-500/25 bg-red-950/30 px-3 py-2 text-sm text-red-300" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg border border-[#c5a15b]/45 bg-[#c5a15b]/10 py-3 font-mono text-[11px] tracking-[0.14em] text-[#e5e7eb] transition hover:border-[#c5a15b] hover:bg-[#c5a15b]/15 disabled:opacity-50"
      >
        {busy ? "Signing in…" : "Enter private desk"}
      </button>
      <p className="text-center font-mono text-[10px] leading-relaxed text-[#9299a3]">
        Not a member yet?{" "}
        <Link href="/apply" className="text-[#c5a15b] hover:text-[#e5e7eb]">
          Join the house
        </Link>
      </p>
    </form>
  );
}