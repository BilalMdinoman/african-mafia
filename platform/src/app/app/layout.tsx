import { AppShell } from "@/components/app-shell";
import { DeskMotion } from "@/components/desk-motion";
import { avatarPublicUrl } from "@/lib/avatars";
import { EMPTY_DESK_OPERATOR, type DeskOperator } from "@/lib/desk-operator";
import { getProfile } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export default async function PrivateAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let operator: DeskOperator = { ...EMPTY_DESK_OPERATOR };
  if (hasSupabaseEnv()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const profile = await getProfile();
      operator = {
        email: user?.email ?? null,
        displayName: profile?.display_name ?? null,
        username: profile?.username ?? null,
        avatarUrl: avatarPublicUrl(profile?.avatar_path),
        membershipNumber: profile?.membership_number ?? null,
        role: profile?.role ?? null,
        standing: profile?.standing ?? null,
      };
    } catch {
      operator = { ...EMPTY_DESK_OPERATOR };
    }
  }

  return (
    <AppShell operator={operator}>
      <DeskMotion>{children}</DeskMotion>
    </AppShell>
  );
}