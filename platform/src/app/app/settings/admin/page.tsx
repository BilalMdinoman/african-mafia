import { AdminFounderPanel } from "@/components/settings/admin-founder-panel";
import { getProfile, isFounderRole } from "@/lib/auth/roles";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function AdminSettingsPage() {
  const profile = await getProfile();
  if (!isFounderRole(profile)) {
    redirect("/app/settings/profile");
  }
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-medium text-zinc-100">Founder administration</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Members, payments, revenue and billing configuration. Server-enforced founder access only.
        </p>
      </header>
      <Link
        href="/app/settings/admin/meetings"
        className="block rounded-2xl border border-[var(--am-gold)]/30 bg-[var(--am-gold)]/[0.06] px-5 py-4 transition-colors hover:border-[var(--am-gold)]/50"
      >
        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--am-gold)]">
          Meetings management
        </p>
        <p className="mt-1 text-sm text-zinc-300">
          Full create, edit, cancel, and delete — host, admission, chat, speaking queue, and screen-share
          policies.
        </p>
      </Link>
      <AdminFounderPanel />
    </div>
  );
}