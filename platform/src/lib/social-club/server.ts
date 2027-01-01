import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { getDeskStats } from "@/lib/desk-stats";
import type { FeedItem, SocialClubData } from "./types";

function formatTime(iso: string) {
  try {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  } catch {
    return "—:—";
  }
}

function emptySocial(): SocialClubData {
  return {
    regime: {
      value: "No wire",
      hint: "Night Wire fills when Grok ingests token reports",
      tone: "neutral",
    },
    intake: { value: "—", hint: "Membership applications & inquiries", tone: "neutral" },
    members: { value: "—", hint: "Cleared operators on the house roster", tone: "neutral" },
    health: { value: "Standby", hint: "Desk APIs configured", tone: "neutral" },
    feed: [],
  };
}

export async function getSocialClubData(): Promise<SocialClubData> {
  const stats = await getDeskStats();
  if (!hasServiceRoleEnv()) return emptySocial();

  const admin = createAdminClient();
  const [wireRes, appsRes, eventsRes] = await Promise.all([
    admin
      .from("token_research_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    admin
      .from("membership_applications")
      .select("id", { count: "exact", head: true })
      .in("status", [
        "application_submitted",
        "awaiting_payment",
        "payment_submitted",
        "pending_verification",
        "additional_evidence_required",
      ]),
    admin
      .from("intelligence_ingest_events")
      .select("id, provider, status, error_message, payload, created_at")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const wireCount = wireRes.count ?? 0;
  const pendingApps = appsRes.count ?? 0;
  const pendingInquiries = stats.pendingInquiries ?? 0;
  const intakeTotal = pendingApps + pendingInquiries;
  const cleared = stats.clearedMembers ?? 0;

  const feed: FeedItem[] = [];
  for (const ev of eventsRes.data ?? []) {
    const payload = ev.payload as { symbol?: string; mint?: string; duplicate?: boolean } | null;
    const symbol = payload?.symbol ?? payload?.mint?.slice(0, 8) ?? "token";
    if (ev.status === "accepted") {
      feed.push({
        id: ev.id,
        time: formatTime(ev.created_at),
        tag: "NIGHT WIRE",
        body: payload?.duplicate
          ? `Duplicate ingest ignored for ${symbol}.`
          : `Grok report ingested for ${symbol}.`,
        tone: "positive",
      });
    } else if (ev.status === "rejected") {
      feed.push({
        id: ev.id,
        time: formatTime(ev.created_at),
        tag: "NIGHT WIRE",
        body: ev.error_message ?? `Ingest rejected for ${symbol}.`,
        tone: "caution",
      });
    } else {
      feed.push({
        id: ev.id,
        time: formatTime(ev.created_at),
        tag: "NIGHT WIRE",
        body: ev.error_message ?? "Ingest error — check server logs.",
        tone: "risk",
      });
    }
  }

  return {
    regime: {
      value: wireCount > 0 ? `${wireCount} live` : "No wire",
      hint:
        wireCount > 0
          ? "Active token reports on Night Wire"
          : "Trigger Grok webhook with a Solana mint to populate",
      tone: wireCount > 0 ? "positive" : "neutral",
    },
    intake: {
      value: intakeTotal > 0 ? String(intakeTotal) : "Clear",
      hint:
        intakeTotal > 0
          ? `${pendingApps} application(s) · ${pendingInquiries} inquiry queue`
          : "No pending applications or clearance queue",
      tone: intakeTotal > 0 ? "caution" : "neutral",
    },
    members: {
      value: String(cleared),
      hint: cleared === 1 ? "Cleared operator on roster" : `${cleared} cleared operators`,
      tone: cleared > 0 ? "positive" : "neutral",
    },
    health: {
      value: stats.authConfigured ? "Operational" : "Config",
      hint: stats.authConfigured ? "Supabase auth & service role live" : "Missing Supabase env on server",
      tone: stats.authConfigured ? "positive" : "risk",
    },
    feed,
  };
}