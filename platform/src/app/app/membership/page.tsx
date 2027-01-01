import Link from "next/link";
import { MemberRenewalPanel } from "@/components/membership/member-renewal-panel";
import { getProfile } from "@/lib/auth/roles";
import { evaluatePlatformAccess } from "@/lib/membership/access";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export default async function MembershipPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const profile = await getProfile();
  const access = user ? await evaluatePlatformAccess(profile, user.id) : null;

  let monthlyNgn = 5000;
  if (hasServiceRoleEnv()) {
    const admin = createAdminClient();
    const { data: plan } = await admin
      .from("membership_plans")
      .select("monthly_fee_ngn")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (plan?.monthly_fee_ngn != null) monthlyNgn = Number(plan.monthly_fee_ngn);
  }

  const isMember = Boolean(user && profile?.standing === "cleared");

  return (
    <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-white/[0.08] bg-[#0B0D12]/90 p-6">
      <h1 className="text-xl font-medium text-zinc-100">Membership &amp; renewal</h1>
      <p className="text-sm text-zinc-500">
        Manual OPay (NGN) and crypto (USD when configured). Renewals extend only after Founder
        approval.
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

      {isMember ? (
        <MemberRenewalPanel monthlyNgn={monthlyNgn} />
      ) : (
        <Link
          href="/apply"
          className="inline-block font-mono text-[10px] uppercase tracking-wider text-[var(--am-gold)]"
        >
          New applicant? Start application →
        </Link>
      )}

      {user && access?.subscription?.expires_at ? (
        <p className="font-mono text-[10px] text-zinc-600">
          Subscription ends: {new Date(access.subscription.expires_at).toLocaleDateString()}
        </p>
      ) : null}
    </div>
  );
}