import { getProfile } from "@/lib/auth/roles";
import { avatarPublicUrl } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/settings/profile-form";

export default async function ProfileSettingsPage() {
  const profile = await getProfile();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-medium tracking-tight text-zinc-100">Profile</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Display identity and membership standing. Profile photos are stored in your member avatars bucket.
        </p>
      </header>
      <ProfileForm
        email={user?.email ?? ""}
        profile={profile}
        initialAvatarUrl={avatarPublicUrl(profile?.avatar_path)}
      />
    </div>
  );
}