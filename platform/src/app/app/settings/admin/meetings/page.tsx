import { AdminMeetingsManager } from "@/components/settings/admin-meetings-manager";
import { getProfile, isFounderRole } from "@/lib/auth/roles";
import { redirect } from "next/navigation";

export default async function AdminMeetingsPage() {
  const profile = await getProfile();
  if (!isFounderRole(profile)) {
    redirect("/app/settings/profile");
  }
  return <AdminMeetingsManager defaultHostId={profile!.id} />;
}