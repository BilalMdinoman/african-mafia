import { WalletDashboard } from "@/components/wallet/wallet-dashboard";
import { getProfile, isFounderRole } from "@/lib/auth/roles";

export default async function WalletPage() {
  const profile = await getProfile();
  const isFounder = isFounderRole(profile);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header>
        <h1 className="text-xl font-medium text-zinc-100">Desk wallet</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Real-time SOL, SPL tokens, and recent activity for the public address you registered in Settings.
          Read-only — no Phantom popup on this page.
        </p>
      </header>
      <WalletDashboard isFounder={isFounder} />
    </div>
  );
}