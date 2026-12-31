import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/membership/refs";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  applicationReference: z.string(),
  accessToken: z.string(),
  senderName: z.string().optional(),
  transactionReference: z.string().optional(),
  transactionHash: z.string().optional(),
  blockchainNetwork: z.string().optional(),
  amount: z.number().positive(),
  paymentDate: z.string().optional(),
  idempotencyKey: z.string().min(8).max(64),
});

export async function POST(request: Request) {
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: app } = await admin
    .from("membership_applications")
    .select("id, status")
    .eq("application_reference", parsed.data.applicationReference)
    .eq("access_token_hash", hashToken(parsed.data.accessToken))
    .maybeSingle();

  if (!app) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const { data: invoice } = await admin
    .from("invoices")
    .select("id")
    .eq("application_id", app.id)
    .eq("status", "issued")
    .order("issued_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!invoice) {
    return NextResponse.json({ error: "No open invoice" }, { status: 400 });
  }

  const { data: existing } = await admin
    .from("payment_submissions")
    .select("id")
    .eq("idempotency_key", parsed.data.idempotencyKey)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true, status: "pending_verification" });
  }

  const { error: subErr } = await admin.from("payment_submissions").insert({
    invoice_id: invoice.id,
    sender_name: parsed.data.senderName ?? null,
    transaction_reference: parsed.data.transactionReference ?? null,
    transaction_hash: parsed.data.transactionHash ?? null,
    blockchain_network: parsed.data.blockchainNetwork ?? null,
    amount: parsed.data.amount,
    payment_date: parsed.data.paymentDate ?? null,
    status: "pending_verification",
    idempotency_key: parsed.data.idempotencyKey,
  });

  if (subErr) {
    console.error(subErr);
    return NextResponse.json({ error: "Could not record submission" }, { status: 500 });
  }

  await admin
    .from("membership_applications")
    .update({ status: "pending_verification" })
    .eq("id", app.id);

  return NextResponse.json({ ok: true, status: "pending_verification" });
}