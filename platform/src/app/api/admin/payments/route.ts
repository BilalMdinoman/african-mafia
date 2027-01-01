import { requireFounder } from "@/lib/auth/roles";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

const PENDING = ["payment_submitted", "pending_verification", "additional_evidence_required"];

export async function GET(request: Request) {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const filter = new URL(request.url).searchParams.get("filter") ?? "pending";
  const admin = createAdminClient();

  let submissions: Record<string, unknown>[] = [];

  if (filter !== "invoices") {
    let subQuery = admin
      .from("payment_submissions")
      .select(
        `
        id, amount, status, sender_name, transaction_reference, submitted_at, rejection_reason, receipt_storage_path,
        invoices (
          invoice_reference, currency, invoice_type, member_id,
          membership_applications ( application_reference, full_name, email )
        )
      `,
      )
      .order("submitted_at", { ascending: false })
      .limit(80);

    if (filter === "pending") subQuery = subQuery.in("status", PENDING);
    else if (filter === "approved" || filter === "revenue")
      subQuery = subQuery.eq("status", "approved");
    else if (filter === "rejected") subQuery = subQuery.eq("status", "rejected");

    const { data, error } = await subQuery;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    submissions = data ?? [];
  }

  const { data: invoices } = await admin
    .from("invoices")
    .select(
      "id, invoice_reference, invoice_type, amount, currency, status, issued_at, member_id, application_id",
    )
    .order("issued_at", { ascending: false })
    .limit(80);

  const { data: payments } = await admin
    .from("payments")
    .select("amount, currency, verified_at")
    .order("verified_at", { ascending: false })
    .limit(500);

  let revenueNgn = 0;
  let revenueUsd = 0;
  for (const p of payments ?? []) {
    const n = Number(p.amount);
    if (p.currency === "NGN") revenueNgn += n;
    else if (p.currency === "USD") revenueUsd += n;
  }

  const { count: pendingCount } = await admin
    .from("payment_submissions")
    .select("id", { count: "exact", head: true })
    .in("status", PENDING);

  return NextResponse.json({
    submissions: submissions ?? [],
    invoices: invoices ?? [],
    revenue: {
      totalNgn: Math.round(revenueNgn),
      totalUsd: Math.round(revenueUsd * 100) / 100,
      paymentCount: payments?.length ?? 0,
    },
    counts: { pending: pendingCount ?? 0 },
  });
}