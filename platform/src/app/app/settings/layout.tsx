import { SettingsShell } from "@/components/settings/settings-shell";
import { getProfile, isFounderRole } from "@/lib/auth/roles";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  const showAdmin = isFounderRole(profile);
  return <SettingsShell showAdmin={showAdmin}>{children}</SettingsShell>;
}