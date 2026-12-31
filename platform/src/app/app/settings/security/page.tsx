import Link from "next/link";

export default function SecuritySettingsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-medium text-zinc-100">Security</h1>
        <p className="mt-1 text-sm text-zinc-500">Password, sessions and account protection.</p>
      </header>
      <div className="space-y-4 text-sm text-zinc-400">
        <p>
          Authentication: <strong className="text-zinc-200">Email + password</strong> (Supabase). No
          public signup — accounts are issued after Founder approval.
        </p>
        <p>
          Reset password via Supabase recovery email when configured in your project dashboard.
        </p>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="rounded-full border border-white/[0.1] px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-zinc-300"
          >
            Sign out all sessions (this device)
          </button>
        </form>
        <Link href="/login" className="text-[var(--am-gold)] underline-offset-2 hover:underline">
          Return to login
        </Link>
      </div>
    </div>
  );
}