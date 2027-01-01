import { AdminShell } from "@/components/admin/admin-shell";
import { EMPTY_DESK_OPERATOR, type DeskOperator } from "@/lib/desk-operator";
import { getProfile, isFounderRole } from "@/lib/auth/roles";
import { avatarPublicUrl } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function FounderAdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!isFounderRole(profile)) {
    redirect("/app");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const operator: DeskOperator = {
    email: user?.email ?? null,
    displayName: profile?.display_name ?? null,
    username: profile?.username ?? null,
    avatarUrl: avatarPublicUrl(profile?.avatar_path),
    membershipNumber: profile?.membership_number ?? null,
    role: profile?.role ?? null,
    standing: profile?.standing ?? null,
  };

  return <AdminShell operator={operator ?? EMPTY_DESK_OPERATOR}>{children}</AdminShell>;
}