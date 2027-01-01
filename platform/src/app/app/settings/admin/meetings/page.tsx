import { redirect } from "next/navigation";

export default function LegacyAdminMeetingsPage() {
  redirect("/app/admin/meetings");
}