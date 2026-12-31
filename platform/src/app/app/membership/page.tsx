import Link from "next/link";
import { getProfile } from "@/lib/auth/roles";
import { evaluatePlatformAccess } from "@/lib/membership/access";
import { createClient } from "@/lib/supabase/server";

export default async function MembershipPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const profile = await getProfile();
  const access = user ? await evaluatePlatformAccess(profile, user.id) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-white/[0.08] bg-[#0B0D12]/90 p-6">
      <h1 className="text-xl font-medium text-zinc-100">Membership &amp; renewal</h1>
      <p className="text-sm text-zinc-500">
        Manual OPay (NGN) and crypto (USD when configured). Renewals extend only after Founder approval.
      </p>
      {access?.inGrace ? (
        <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Grace period — complete renewal to keep desk access.
        </p>
      ) : null}
      {access && !access.allowed && access.reason === "expired" ? (
        <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          Membership expired — private sections are restricted until renewal is approved.
        </p>
      ) : null}
      <Link
        href="/apply"
        className="inline-block font-mono text-[10px] uppercase tracking-wider text-[var(--am-gold)]"
      >
        New applicant? Start application →
      </Link>
      <p className="text-xs text-zinc-600">
        Member renewal submission UI (invoice + evidence) connects after migration 003 is applied.
      </p>
    </div>
  );
}