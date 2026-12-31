import { createClient } from "@/lib/supabase/server";

export type ProfileRow = {
  id: string;
  display_name: string | null;
  username: string | null;
  role: "member" | "admin" | "founder";
  standing: string;
  membership_number: string | null;
  membership_started_at: string | null;
  avatar_path: string | null;
  contact_phone: string | null;
};

export async function getProfile(): Promise<ProfileRow | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data as ProfileRow | null;
}

export function isFounderRole(profile: Pick<ProfileRow, "role"> | null): boolean {
  return profile?.role === "founder";
}

export async function requireFounder(): Promise<ProfileRow> {
  const profile = await getProfile();
  if (!profile || !isFounderRole(profile)) {
    throw new Error("FORBIDDEN");
  }
  return profile;
}