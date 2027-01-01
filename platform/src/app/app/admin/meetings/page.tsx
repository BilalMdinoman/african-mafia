import { AdminMeetingsWorkspace } from "@/components/admin/admin-meetings-workspace";
import { getProfile } from "@/lib/auth/roles";

export default async function FounderAdminMeetingsPage() {
  const profile = await getProfile();
  return <AdminMeetingsWorkspace defaultHostId={profile?.id ?? ""} />;
}