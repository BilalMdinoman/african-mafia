import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/** Grok / bookmarks: /reports → member Night Wire (not public). */
export default async function ReportsEntryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/app/night-wire");
  }

  redirect("/app/night-wire");
}