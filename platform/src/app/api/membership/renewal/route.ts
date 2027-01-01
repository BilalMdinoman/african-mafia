import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { newReference } from "@/lib/membership/refs";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST() {
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: plan } = await admin
    .from("membership_plans")
    .select("id, monthly_fee_ngn, monthly_fee_usd, duration_days")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!plan?.monthly_fee_ngn) {
    return NextResponse.json({ error: "Renewal plan not configured" }, { status: 503 });
  }

  const { data: open } = await admin
    .from("invoices")
    .select("id, invoice_reference, amount, currency, status")
    .eq("member_id", user.id)
    .eq("invoice_type", "renewal")
    .eq("status", "issued")
    .order("issued_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (open) {
    return NextResponse.json({
      invoiceReference: open.invoice_reference,
      amount: Number(open.amount),
      currency: open.currency,
      existing: true,
    });
  }

  const invoiceRef = newReference("INV");
  const { data: invoice, error } = await admin
    .from("invoices")
    .insert({
      invoice_reference: invoiceRef,
      member_id: user.id,
      plan_id: plan.id,
      invoice_type: "renewal",
      amount: plan.monthly_fee_ngn,
      currency: "NGN",
      payment_method: "opay_ngn",
      status: "issued",
    })
    .select("invoice_reference, amount, currency")
    .single();

  if (error || !invoice) {
    console.error(error);
    return NextResponse.json({ error: "Could not create renewal invoice" }, { status: 500 });
  }

  return NextResponse.json({
    invoiceReference: invoice.invoice_reference,
    amount: Number(invoice.amount),
    currency: invoice.currency,
    existing: false,
  });
}