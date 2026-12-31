import { ThemeSettingsPanel } from "@/components/settings/theme-settings-panel";

export default function ThemeSettingsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-medium text-zinc-100">Theme</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Desk accent and display mode apply across navigation, panels, inputs, and charts.
        </p>
      </header>
      <ThemeSettingsPanel />
    </div>
  );
}