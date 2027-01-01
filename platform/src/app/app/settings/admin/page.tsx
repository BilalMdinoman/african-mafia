import { redirect } from "next/navigation";

export default function LegacySettingsAdminPage() {
  redirect("/app/admin");
}