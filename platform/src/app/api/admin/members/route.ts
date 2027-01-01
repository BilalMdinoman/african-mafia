import { requireFounder } from "@/lib/auth/roles";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const q = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";

  const admin = createAdminClient();
  const { data: profiles, error } = await admin
    .from("profiles")
    .select(
      "id, display_name, username, role, standing, membership_number, membership_started_at, avatar_path, contact_phone",
    )
    .order("membership_started_at", { ascending: false, nullsFirst: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: subs } = await admin
    .from("subscriptions")
    .select("member_id, status, expires_at, starts_at")
    .order("expires_at", { ascending: false });

  const { data: apps } = await admin
    .from("membership_applications")
    .select(
      "id, application_reference, full_name, email, currency, status, created_at, reviewed_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const subByMember = new Map<string, { status: string; expires_at: string; starts_at: string }>();
  for (const s of subs ?? []) {
    if (!subByMember.has(s.member_id)) subByMember.set(s.member_id, s);
  }

  const { data: authList } = await admin.auth.admin.listUsers({ perPage: 500 });
  const emailById = new Map(
    (authList?.users ?? []).map((u) => [u.id, u.email?.toLowerCase() ?? ""]),
  );

  let members = (profiles ?? []).map((p) => ({
    ...p,
    email: emailById.get(p.id) ?? null,
    subscription: subByMember.get(p.id) ?? null,
  }));

  if (q) {
    members = members.filter(
      (m) =>
        m.display_name?.toLowerCase().includes(q) ||
        m.email?.includes(q) ||
        m.membership_number?.toLowerCase().includes(q),
    );
  }

  return NextResponse.json({ members, applications: apps ?? [] });
}