import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/** Lightweight check for public landing: show Sign in vs Join the house. */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ signedIn: false, cleared: false });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("standing, role")
    .eq("id", user.id)
    .maybeSingle();

  const cleared =
    profile?.standing === "cleared" ||
    profile?.role === "founder" ||
    profile?.role === "admin";

  return NextResponse.json({
    signedIn: true,
    cleared: Boolean(cleared),
    deskPath: cleared ? "/app" : "/login",
  });
}