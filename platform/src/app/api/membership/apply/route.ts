import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { generateAccessToken, hashToken, newReference } from "@/lib/membership/refs";
import { NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  contact: z.string().max(80).optional(),
  currency: z.enum(["NGN", "USD"]),
  paymentMethod: z.enum(["opay_ngn", "crypto_usd"]),
});

export async function POST(request: Request) {
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid application" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: plan } = await admin
    .from("membership_plans")
    .select("id, initiation_fee_ngn, initiation_fee_usd, monthly_fee_ngn, monthly_fee_usd")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!plan) {
    return NextResponse.json({ error: "No active membership plan" }, { status: 503 });
  }

  const { currency, paymentMethod } = parsed.data;
  if (paymentMethod === "crypto_usd") {
    const { data: cfg } = await admin.from("billing_platform_config").select("crypto_enabled").eq("id", 1).single();
    if (!cfg?.crypto_enabled) {
      return NextResponse.json(
        { error: "Cryptocurrency payments are not available yet. Choose NGN or try again later." },
        { status: 400 },
      );
    }
  }

  const amount =
    currency === "NGN" ? Number(plan.initiation_fee_ngn) : plan.initiation_fee_usd != null ? Number(plan.initiation_fee_usd) : null;

  if (amount == null || Number.isNaN(amount)) {
    return NextResponse.json(
      { error: `Initiation fee not configured for ${currency}. Contact the house.` },
      { status: 400 },
    );
  }

  const accessToken = generateAccessToken();
  const appRef = newReference("AM");
  const invoiceRef = newReference("INV");

  const { data: application, error: appErr } = await admin
    .from("membership_applications")
    .insert({
      application_reference: appRef,
      access_token_hash: hashToken(accessToken),
      full_name: parsed.data.fullName,
      email: parsed.data.email.toLowerCase(),
      contact: parsed.data.contact ?? null,
      plan_id: plan.id,
      currency,
      payment_method: paymentMethod,
      status: "awaiting_payment",
    })
    .select("id")
    .single();

  if (appErr || !application) {
    console.error(appErr);
    return NextResponse.json({ error: "Could not save application" }, { status: 500 });
  }

  const { error: invErr } = await admin.from("invoices").insert({
    invoice_reference: invoiceRef,
    application_id: application.id,
    plan_id: plan.id,
    invoice_type: "initiation",
    amount,
    currency,
    payment_method: paymentMethod,
    status: "issued",
    expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
  });

  if (invErr) {
    console.error(invErr);
    return NextResponse.json({ error: "Could not create invoice" }, { status: 500 });
  }

  return NextResponse.json({
    applicationReference: appRef,
    accessToken,
    invoiceReference: invoiceRef,
    amount,
    currency,
    status: "awaiting_payment",
  });
}