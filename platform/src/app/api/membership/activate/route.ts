import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { hashToken, newReference } from "@/lib/membership/refs";
import { writeAudit } from "@/lib/membership/audit";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  token: z.string().min(16),
  password: z.string().min(8).max(72),
});

export async function POST(request: Request) {
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const admin = createAdminClient();
  const tokenHash = hashToken(parsed.data.token);

  const { data: invite, error: invErr } = await admin
    .from("account_invitations")
    .select("id, application_id, email, expires_at, used_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (invErr || !invite) return NextResponse.json({ error: "Invalid invitation" }, { status: 400 });
  if (invite.used_at) return NextResponse.json({ error: "Invitation already used" }, { status: 400 });
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "Invitation expired" }, { status: 400 });
  }

  const { data: app } = await admin
    .from("membership_applications")
    .select("id, full_name, email, plan_id")
    .eq("id", invite.application_id)
    .single();

  if (!app || app.email.toLowerCase() !== invite.email.toLowerCase()) {
    return NextResponse.json({ error: "Invitation mismatch" }, { status: 400 });
  }

  const { data: list } = await admin.auth.admin.listUsers({ perPage: 500 });
  if (list?.users.some((u) => u.email?.toLowerCase() === app.email.toLowerCase())) {
    return NextResponse.json({ error: "Account already exists — sign in instead" }, { status: 400 });
  }

  const { data: authUser, error: createErr } = await admin.auth.admin.createUser({
    email: app.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: app.full_name },
  });

  if (createErr || !authUser.user) {
    return NextResponse.json({ error: createErr?.message ?? "Could not create account" }, { status: 500 });
  }

  const userId = authUser.user.id;
  const membershipNumber = newReference("MEM");

  const { data: plan } = app.plan_id
    ? await admin.from("membership_plans").select("duration_days").eq("id", app.plan_id).single()
    : { data: null };
  const days = plan?.duration_days ?? 30;
  const now = new Date();
  const expires = new Date(now.getTime() + days * 86400000).toISOString();

  await admin.from("profiles").upsert({
    id: userId,
    display_name: app.full_name,
    role: "member",
    standing: "cleared",
    membership_number: membershipNumber,
    membership_started_at: now.toISOString(),
  });

  await admin.from("subscriptions").insert({
    member_id: userId,
    plan_id: app.plan_id,
    status: "active",
    starts_at: now.toISOString(),
    expires_at: expires,
  });

  await admin
    .from("account_invitations")
    .update({ used_at: now.toISOString() })
    .eq("id", invite.id);

  await admin
    .from("membership_applications")
    .update({ status: "membership_active" })
    .eq("id", app.id);

  await writeAudit(userId, "account.activated", "membership_application", app.id, {
    membership_number: membershipNumber,
  });

  return NextResponse.json({ ok: true, email: app.email });
}