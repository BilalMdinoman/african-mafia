import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export default function Home() {
  const authReady = hasSupabaseEnv();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-am-surface px-6 py-16 text-am-ink">
      <p className="font-mono text-[11px] tracking-[0.2em] text-am-gold">AFRICAN MAFIA</p>
      <h1 className="mt-3 text-center text-3xl font-medium tracking-tight md:text-4xl">
        Private desk
      </h1>
      <p className="mt-4 max-w-md text-center text-sm leading-relaxed text-am-meta">
        Public charter lives on the static landing page. Cleared members enter the operating
        platform here.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/login"
          className="rounded border border-am-gold/60 bg-am-elevated px-6 py-2.5 text-center font-mono text-[11px] tracking-wider text-am-ink hover:border-am-gold"
        >
          Member sign in (email + password)
        </Link>
        <Link
          href="/app"
          className="rounded border border-am-hairline px-6 py-2.5 text-center font-mono text-[11px] tracking-wider text-am-meta hover:text-am-ink"
        >
          Preview desk shell
        </Link>
      </div>
      {!authReady ? (
        <p className="mt-8 max-w-lg text-center font-mono text-[10px] leading-relaxed text-am-caution">
          Supabase env not set — auth is off for local UI work. Copy .env.local.example to
          .env.local when you connect the database.
        </p>
      ) : null}
    </div>
  );
}