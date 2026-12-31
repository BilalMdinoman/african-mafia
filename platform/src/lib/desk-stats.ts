import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export type DeskStats = {
  clearedMembers: number | null;
  pendingInquiries: number | null;
  authConfigured: boolean;
};

export async function getDeskStats(): Promise<DeskStats> {
  const authConfigured = hasSupabaseEnv();
  if (!authConfigured || !hasServiceRoleEnv()) {
    return { clearedMembers: null, pendingInquiries: null, authConfigured };
  }

  try {
    const admin = createAdminClient();
    const [members, inquiries] = await Promise.all([
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("standing", "cleared"),
      admin
        .from("clearance_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),
    ]);

    return {
      clearedMembers: members.count ?? 0,
      pendingInquiries: inquiries.count ?? 0,
      authConfigured: true,
    };
  } catch {
    return { clearedMembers: null, pendingInquiries: null, authConfigured: true };
  }
}