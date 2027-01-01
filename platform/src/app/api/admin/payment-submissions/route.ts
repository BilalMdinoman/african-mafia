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
  const { data, error } = await admin
    .from("payment_submissions")
    .select(
      `
      id, amount, status, sender_name, transaction_reference, transaction_hash, submitted_at, rejection_reason,
      receipt_storage_path,
      invoices (
        invoice_reference, currency, amount, invoice_type,
        membership_applications ( id, application_reference, full_name, email, status )
      )
    `,
    )
    .in("status", ["payment_submitted", "pending_verification", "additional_evidence_required"])
    .order("submitted_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ submissions: data });
}