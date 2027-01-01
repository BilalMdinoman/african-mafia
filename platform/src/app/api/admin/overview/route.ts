import { requireFounder } from "@/lib/auth/roles";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();

  const [
    profilesRes,
    appsPendingRes,
    paymentsPendingRes,
    paymentsRes,
    meetingsRes,
    auditRes,
    subsRes,
  ] = await Promise.all([
    admin.from("profiles").select("id, standing, role", { count: "exact", head: false }),
    admin
      .from("membership_applications")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending_verification", "payment_submitted", "awaiting_payment"]),
    admin
      .from("payment_submissions")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending_verification", "payment_submitted", "additional_evidence_required"]),
    admin.from("payments").select("amount, currency, verified_at").order("verified_at", { ascending: false }).limit(500),
    admin
      .from("meetings")
      .select("id, title, status, scheduled_start")
      .gte("scheduled_start", now)
      .neq("status", "cancelled")
      .order("scheduled_start", { ascending: true })
      .limit(5),
    admin
      .from("audit_logs")
      .select("id, action, entity_type, created_at, payload")
      .order("created_at", { ascending: false })
      .limit(12),
    admin.from("subscriptions").select("member_id, status, expires_at"),
  ]);

  const profiles = profilesRes.data ?? [];
  const totalMembers = profiles.filter((p) => p.role === "member" || p.role === "admin").length;
  const founders = profiles.filter((p) => p.role === "founder").length;
  const cleared = profiles.filter((p) => p.standing === "cleared").length;
  const suspended = profiles.filter((p) => p.standing === "suspended").length;

  const subs = subsRes.data ?? [];
  const expiredMembers = subs.filter(
    (s) => new Date(s.expires_at).getTime() < Date.now() && s.status !== "complimentary",
  ).length;

  const payments = paymentsRes.data ?? [];
  let revenueNgn = 0;
  let revenueUsd = 0;
  for (const p of payments) {
    const amt = Number(p.amount);
    if (p.currency === "NGN") revenueNgn += amt;
    else if (p.currency === "USD") revenueUsd += amt;
  }

  const byMonth = new Map<string, { members: number; revenueNgn: number }>();
  for (const p of payments) {
    const d = new Date(p.verified_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const row = byMonth.get(key) ?? { members: 0, revenueNgn: 0 };
  if (p.currency === "NGN") row.revenueNgn += Number(p.amount);
    byMonth.set(key, row);
  }
  const { count: appCount } = await admin
    .from("membership_applications")
    .select("id", { count: "exact", head: true })
    .gte("created_at", new Date(Date.now() - 180 * 86400000).toISOString());
  void appCount;

  const chart = [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, v]) => ({ month, revenueNgn: Math.round(v.revenueNgn) }));

  return NextResponse.json({
    metrics: {
      totalMembers: totalMembers + founders,
      activeMembers: cleared,
      pendingApplications: appsPendingRes.count ?? 0,
      pendingPayments: paymentsPendingRes.count ?? 0,
      expiredMembers,
      suspendedMembers: suspended,
      revenueNgn: Math.round(revenueNgn),
      revenueUsd: Math.round(revenueUsd * 100) / 100,
    },
    chart,
    upcomingMeetings: meetingsRes.data ?? [],
    recentActivity: auditRes.data ?? [],
    system: {
      supabase: true,
      serviceRole: hasServiceRoleEnv(),
    },
  });
}