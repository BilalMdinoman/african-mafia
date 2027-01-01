import Link from "next/link";
import { MembershipAuthShell } from "@/components/auth/membership-auth-shell";
import { LoginForm } from "./login-form";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const authReady = hasSupabaseEnv();

  return (
    <MembershipAuthShell
      index="PRIVATE DESK — MEMBER ACCESS"
      title="Sign in to the house"
      lede="Email and password for cleared members. No public signup on this form — new operators begin with Join the house (application, invoice, verified payment, then activation)."
      footer={
        <p className="font-mono text-[10px] tracking-wider text-[#9299a3]">
          New here?{" "}
          <Link href="/apply" className="text-[#c5a15b] hover:text-[#e5e7eb]">
            Join the house
          </Link>
        </p>
      }
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#c5a15b]">Credentials</p>
      <p className="mt-1 text-lg font-medium">Member sign in</p>

      {!authReady ? (
        <div className="mt-6 rounded-lg border border-amber-500/30 bg-[#1a2027] p-4 text-sm">
          <p className="font-mono text-[10px] uppercase tracking-wider text-amber-400">Config needed</p>
          <p className="mt-2 text-[#9299a3]">
            Add Supabase keys to <code className="text-[#e5e7eb]">platform/.env.local</code>, then restart{" "}
            <code className="text-[#e5e7eb]">npm run dev</code>.
          </p>
        </div>
      ) : (
        <div className="mt-6">
          <LoginForm nextPath={params.next ?? "/app"} />
        </div>
      )}

      {params.error === "config" ? (
        <p className="mt-4 font-mono text-[11px] text-amber-400">Server auth not configured.</p>
      ) : null}
      {params.error === "auth" ? (
        <p className="mt-4 font-mono text-[11px] text-amber-400">Session could not be restored. Sign in again.</p>
      ) : null}
    </MembershipAuthShell>
  );
}