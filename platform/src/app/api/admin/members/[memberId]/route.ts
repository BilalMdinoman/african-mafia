import { requireFounder } from "@/lib/auth/roles";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ memberId: string }> },
) {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const { memberId } = await params;
  const admin = createAdminClient();

  const { data: profile, error } = await admin
    .from("profiles")
    .select("*")
    .eq("id", memberId)
    .maybeSingle();

  if (error || !profile) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  const { data: user } = await admin.auth.admin.getUserById(memberId);

  const { data: subscriptions } = await admin
    .from("subscriptions")
    .select("id, status, starts_at, expires_at, plan_id, last_payment_id")
    .eq("member_id", memberId)
    .order("expires_at", { ascending: false });

  const { data: invoices } = await admin
    .from("invoices")
    .select("id, invoice_reference, invoice_type, amount, currency, status, issued_at")
    .eq("member_id", memberId)
    .order("issued_at", { ascending: false });

  const invoiceIds = (invoices ?? []).map((i) => i.id);
  const { data: payments } =
    invoiceIds.length > 0
      ? await admin
          .from("payments")
          .select("id, amount, currency, verified_at, invoice_id")
          .in("invoice_id", invoiceIds)
          .order("verified_at", { ascending: false })
      : { data: [] };

  const { data: audit } = await admin
    .from("audit_logs")
    .select("id, action, entity_type, created_at, payload")
    .eq("actor_id", memberId)
    .order("created_at", { ascending: false })
    .limit(20);

  const { data: wallets } = await admin
    .from("member_wallets")
    .select("id, label, pubkey, is_primary, last_sync_at")
    .eq("user_id", memberId);

  return NextResponse.json({
    profile,
    email: user.user?.email ?? null,
    subscriptions: subscriptions ?? [],
    invoices: invoices ?? [],
    payments: payments ?? [],
    activity: audit ?? [],
    wallets: wallets ?? [],
  });
}