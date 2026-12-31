import Link from "next/link";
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
    <div className="flex min-h-screen items-center justify-center bg-am-surface px-4 py-12">
      <div className="w-full max-w-md rounded border border-am-hairline bg-am-panel p-8">
        <p className="font-mono text-[10px] tracking-[0.18em] text-am-gold">CLEARANCE HOLDERS</p>
        <h1 className="mt-2 text-xl font-medium tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-am-meta">
          Email and password for cleared members — same private desk pattern as your other
          house systems. No public signup.
        </p>

        {!authReady ? (
          <div className="mt-6 rounded border border-am-caution/40 bg-am-elevated/50 p-4 text-sm text-am-ink">
            <p className="font-mono text-[10px] uppercase tracking-wider text-am-caution">
              Config needed
            </p>
            <p className="mt-2 text-am-meta">
              Add Supabase keys to <code className="text-am-ink">platform/.env.local</code> then
              restart <code className="text-am-ink">npm run dev</code>.
            </p>
          </div>
        ) : (
          <div className="mt-6">
            <LoginForm nextPath={params.next ?? "/app"} />
          </div>
        )}

        {params.error === "config" ? (
          <p className="mt-4 font-mono text-[11px] text-am-caution">Server auth not configured.</p>
        ) : null}

        <p className="mt-8 text-center font-mono text-[10px] text-am-meta">
          <Link href="/" className="hover:text-am-ink">
            ← Platform home
          </Link>
        </p>
      </div>
    </div>
  );
}