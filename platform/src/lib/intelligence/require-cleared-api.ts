import { createClient } from "@/lib/supabase/server";
import { isFounderRole, type ProfileRow } from "@/lib/auth/roles";
import { NextResponse } from "next/server";

export type ClearedApiUser = {
  userId: string;
  profile: ProfileRow;
};

export async function requireClearedMemberApi():
  Promise<{ ok: true; auth: ClearedApiUser } | { ok: false; response: NextResponse }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Sign in required" }, { status: 401 }),
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, standing, display_name, username, membership_number")
    .eq("id", user.id)
    .maybeSingle();

  const p = profile as ProfileRow | null;
  const allowed =
    p &&
    (isFounderRole(p) ||
      p.standing === "cleared" ||
      p.role === "admin" ||
      p.role === "founder");

  if (!allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Cleared membership required for Night Wire reports" },
        { status: 403 },
      ),
    };
  }

  return { ok: true, auth: { userId: user.id, profile: p } };
}