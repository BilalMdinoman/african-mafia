import { requireFounder } from "@/lib/auth/roles";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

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
  const [{ data: plan }, { data: billing }] = await Promise.all([
    admin.from("membership_plans").select("*").eq("is_active", true).limit(1).maybeSingle(),
    admin.from("billing_platform_config").select("*").eq("id", 1).single(),
  ]);

  return NextResponse.json({ plan, billing });
}

const patchSchema = z.object({
  plan: z
    .object({
      initiation_fee_ngn: z.number().nullable().optional(),
      monthly_fee_ngn: z.number().nullable().optional(),
      initiation_fee_usd: z.number().nullable().optional(),
      monthly_fee_usd: z.number().nullable().optional(),
      duration_days: z.number().int().min(1).max(366).optional(),
    })
    .optional(),
  billing: z
    .object({
      grace_period_days: z.number().int().min(0).max(90).optional(),
      opay_account_name: z.string().min(1).max(120).optional(),
      opay_account_number: z.string().min(1).max(40).optional(),
      crypto_enabled: z.boolean().optional(),
      crypto_asset: z.string().max(40).optional().nullable(),
      crypto_network: z.string().max(40).optional().nullable(),
      crypto_address: z.string().max(120).optional().nullable(),
    })
    .optional(),
});

export async function PATCH(request: Request) {
  let founder;
  try {
    founder = await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const admin = createAdminClient();

  if (parsed.data.plan) {
    const { data: active } = await admin
      .from("membership_plans")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (active) {
      await admin
        .from("membership_plans")
        .update({ ...parsed.data.plan, updated_at: new Date().toISOString() })
        .eq("id", active.id);
    }
  }

  if (parsed.data.billing) {
    await admin
      .from("billing_platform_config")
      .update({ ...parsed.data.billing, updated_at: new Date().toISOString() })
      .eq("id", 1);
  }

  void founder;
  return NextResponse.json({ ok: true });
}