export type SettingsSection = {
  href: string;
  label: string;
  index: string;
  founderOnly?: boolean;
};

export const SETTINGS_SECTIONS: SettingsSection[] = [
  { href: "/app/settings/profile", label: "Profile", index: "01" },
  { href: "/app/settings/wallet", label: "Wallet", index: "02" },
  { href: "/app/settings/theme", label: "Theme", index: "03" },
  { href: "/app/settings/security", label: "Security", index: "04" },
  { href: "/app/settings/preference", label: "Preference", index: "05" },
  { href: "/app/settings/admin", label: "Admin", index: "06", founderOnly: true },
];