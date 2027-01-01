import { requireFounder } from "@/lib/auth/roles";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const { id } = await params;
  const admin = createAdminClient();
  const { data: sub } = await admin
    .from("payment_submissions")
    .select("receipt_storage_path")
    .eq("id", id)
    .maybeSingle();

  if (!sub?.receipt_storage_path) {
    return NextResponse.json({ error: "No receipt on file" }, { status: 404 });
  }

  const { data, error } = await admin.storage
    .from("payment-receipts")
    .createSignedUrl(sub.receipt_storage_path, 300);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: error?.message ?? "Could not open receipt" }, { status: 500 });
  }

  return NextResponse.json({ url: data.signedUrl });
}