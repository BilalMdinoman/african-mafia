import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { requireFounder } from "@/lib/auth/roles";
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
    .from("membership_applications")
    .select(
      "id, application_reference, full_name, email, currency, payment_method, status, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ applications: data });
}