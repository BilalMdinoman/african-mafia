import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/auth/roles";
import { isFounderRole } from "@/lib/auth/roles";

export type SubscriptionRow = {
  status: string;
  expires_at: string;
};

export type PlatformAccess = {
  allowed: boolean;
  reason: "ok" | "no_profile" | "suspended" | "expired" | "no_subscription";
  subscription: SubscriptionRow | null;
  inGrace: boolean;
};

export async function getActiveSubscription(userId: string): Promise<SubscriptionRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("subscriptions")
    .select("status, expires_at")
    .eq("member_id", userId)
    .in("status", ["active", "grace", "complimentary"])
    .order("expires_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

export async function evaluatePlatformAccess(
  profile: ProfileRow | null,
  userId: string,
): Promise<PlatformAccess> {
  if (!profile) return { allowed: false, reason: "no_profile", subscription: null, inGrace: false };
  if (profile.standing === "suspended") {
    return { allowed: false, reason: "suspended", subscription: null, inGrace: false };
  }
  if (isFounderRole(profile)) {
    return { allowed: true, reason: "ok", subscription: null, inGrace: false };
  }

  const sub = await getActiveSubscription(userId);
  if (!sub) {
    if (profile.standing === "cleared") {
      return { allowed: true, reason: "ok", subscription: null, inGrace: false };
    }
    return { allowed: false, reason: "no_subscription", subscription: null, inGrace: false };
  }

  const expires = new Date(sub.expires_at).getTime();
  const now = Date.now();
  if (sub.status === "complimentary" || sub.status === "active") {
    if (expires >= now) return { allowed: true, reason: "ok", subscription: sub, inGrace: false };
  }
  if (sub.status === "grace" && expires >= now) {
    return { allowed: true, reason: "ok", subscription: sub, inGrace: true };
  }

  return { allowed: false, reason: "expired", subscription: sub, inGrace: false };
}

export const MEMBERSHIP_PUBLIC_PATHS = [
  "/login",
  "/apply",
  "/membership",
  "/activate",
  "/auth",
  "/api/membership",
];