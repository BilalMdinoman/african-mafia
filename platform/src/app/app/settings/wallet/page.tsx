import { WalletSettingsPanel } from "@/components/settings/wallet-settings-panel";

export default function WalletSettingsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-medium text-zinc-100">Wallet</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Public Solana addresses only — never seed phrases or private keys.
        </p>
      </header>
      <WalletSettingsPanel />
    </div>
  );
}