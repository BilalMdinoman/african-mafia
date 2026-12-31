import { PreferenceSettingsPanel } from "@/components/settings/preference-settings-panel";

export default function PreferenceSettingsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-medium text-zinc-100">Preference</h1>
        <p className="mt-1 text-sm text-zinc-500">Desk defaults and display options.</p>
      </header>
      <PreferenceSettingsPanel />
    </div>
  );
}