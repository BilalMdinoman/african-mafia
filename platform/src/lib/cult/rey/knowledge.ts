import type { ReyConfig } from "@/lib/cult/rey/config";
import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { listWireTokensForDesk } from "@/lib/intelligence/list-wire-tokens";

/** Authorised platform facts for REY — no invented stats. */
export async function buildReyKnowledgeBundle(
  viewerId: string,
  viewerRole: string | null,
  cfg?: Pick<
    ReyConfig,
    "knowledge_wire" | "knowledge_bagman" | "knowledge_meetings" | "knowledge_social"
  >,
): Promise<string> {
  const parts: string[] = [];
  const flags = {
    wire: cfg?.knowledge_wire ?? true,
    bagman: cfg?.knowledge_bagman ?? true,
    meetings: cfg?.knowledge_meetings ?? true,
    social: cfg?.knowledge_social ?? true,
  };

  if (flags.wire) {
    const tokens = await listWireTokensForDesk(20);
    parts.push(
      "NIGHT WIRE (live intel + Dex snapshot on fetch; say 'as of desk load' if asked):",
      tokens.length
        ? tokens
            .map((t) => {
              const sec = ` mintAuth=${t.mintAuthDisabled} freeze=${t.freezeAuthDisabled} lpLock=${t.lpLockedPct} holders=${t.holders} top10=${t.top10Pct}`;
              return `${t.symbol} grade=${t.grade} desk=${t.desk} price=${t.priceUsd} liq=${t.liquidity} ch24=${t.change} vol24=${t.volume24h} ${sec} — ${t.aiBrief.slice(0, 100)}`;
            })
            .join("\n")
        : "(no active token reports)",
    );
  }

  if (hasServiceRoleEnv()) {
    const admin = createAdminClient();

    if (flags.social) {
      const { count: clearedCount } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("standing", "cleared");
      const { count: walletCount } = await admin
        .from("member_wallets")
        .select("id", { count: "exact", head: true })
        .eq("member_id", viewerId);
      parts.push(
        "SOCIAL CLUB (aggregate only, no private dossiers):",
        `Cleared members on record: ${clearedCount ?? 0}.`,
        `This member's registered watch wallets: ${walletCount ?? 0} (Settings → Wallet to add; /app/wallet for balances).`,
        "Membership: apply → invoice → manual payment proof → Founder verifies → activation link.",
      );
    }

    if (flags.bagman) {
      const { data: bagmanSummary } = await admin
        .from("bagman_positions")
        .select("ticker, side, status, mark_price_usd, entry_price_usd, realised_pnl_usd")
        .eq("member_id", viewerId)
        .in("status", ["OPEN", "PARTIAL"])
        .limit(8);
      parts.push(
        "BAGMAN (this member open positions only):",
        bagmanSummary?.length
          ? bagmanSummary
              .map((p) => {
                const mark = p.mark_price_usd != null ? Number(p.mark_price_usd) : null;
                const entry = Number(p.entry_price_usd);
                const upnl =
                  mark != null && Number.isFinite(entry)
                    ? ((mark - entry) / entry) * (p.side === "LONG" ? 1 : -1)
                    : null;
                return `${p.ticker} ${p.side} unrealised~${upnl != null ? `${(upnl * 100).toFixed(1)}%` : "—"} realised=$${p.realised_pnl_usd} (${p.status})`;
              })
              .join("\n")
          : "(no open positions logged for this member)",
      );

      const { data: deskFlags } = await admin
        .from("bagman_desk_flags")
        .select("symbol, mint, status, note, created_at")
        .order("created_at", { ascending: false })
        .limit(6);
      parts.push(
        "BAGMAN DESK FLAGS (house-wide signals, not personal advice):",
        deskFlags?.length
          ? deskFlags
              .map(
                (f) =>
                  `${f.symbol ?? f.mint?.slice(0, 8)} [${f.status}] ${(f.note ?? "").slice(0, 100)}`,
              )
              .join("\n")
          : "(no recent desk flags)",
      );
      parts.push(
        "BAGMAN P&L (how to explain if asked): unrealised from entry vs mark on logged OPEN positions; realised from closed legs on the ledger — not on-chain autopilot.",
      );
    }

    if (flags.meetings) {
      const now = new Date().toISOString();
      const { data: meetings } = await admin
        .from("meetings")
        .select("id, title, scheduled_start, status, category, member_visibility")
        .gte("scheduled_start", now)
        .neq("status", "cancelled")
        .order("scheduled_start", { ascending: true })
        .limit(5);
      const meetingLines: string[] = [];
      for (const m of meetings ?? []) {
        const { count: roster } = await admin
          .from("meeting_member_roster")
          .select("member_id", { count: "exact", head: true })
          .eq("meeting_id", m.id);
        const { count: invited } = await admin
          .from("meeting_invitations")
          .select("id", { count: "exact", head: true })
          .eq("meeting_id", m.id);
        meetingLines.push(
          `${m.title} — ${m.scheduled_start} (${m.status}, ${m.category}, vis=${m.member_visibility}) roster=${roster ?? 0} invites=${invited ?? 0}`,
        );
      }
      parts.push("UPCOMING MEETINGS:", meetingLines.length ? meetingLines.join("\n") : "(none scheduled)");

      const { data: liveMeetings } = await admin
        .from("meetings")
        .select("id, title, status")
        .eq("status", "live")
        .limit(3);
      if (liveMeetings?.length) {
        const liveLines: string[] = [];
        for (const m of liveMeetings) {
          const { count: present } = await admin
            .from("meeting_participants")
            .select("id", { count: "exact", head: true })
            .eq("meeting_id", m.id)
            .is("left_at", null);
          liveLines.push(`${m.title} LIVE now — ~${present ?? 0} in room`);
        }
        parts.push("LIVE MEETINGS NOW:", liveLines.join("\n"));
      }
    }
  }

  parts.push(
    "PLATFORM (guidance only):",
    "- Cult: @rey, reply to REY, or (if Founder enables) auto-join in Normal/Social mode.",
    "- Settings → Wallet: add public Solana addresses; balances on /app/wallet.",
    "- Apply: /apply → invoice → upload OPay receipt → Founder verifies in admin → activation email.",
    "- Bagman: log trades for P&L; desk flags come from Night Wire queue.",
    "- Meetings: roster on scheduled rooms; join from desk when live.",
    "ADMIN (Founder-only — describe process, never expose member PII in Cult):",
    "- /app/admin — membership applications, payment verification, clearance.",
    "- /app/admin/rey — REY participation, model, memory, knowledge sources, cost/latency logs.",
    "- Grok Night Wire ingest → token reports → desk; REY reads active reports only.",
  );

  parts.push(
    "Privacy: never expose other members' private wallet or payment details in Cult. Admin paths are internal — describe process without naming people by role title.",
  );
  void viewerRole;

  return parts.join("\n\n");
}

export async function loadReyMemories(
  channelId: string,
  viewerRole?: string | null,
): Promise<string> {
  if (!hasServiceRoleEnv()) return "";
  const isFounder = viewerRole === "founder";
  const admin = createAdminClient();

  let houseQ = admin
    .from("rey_memories")
    .select("summary, origin")
    .eq("scope", "house")
    .order("created_at", { ascending: false })
    .limit(10);
  houseQ = isFounder ? houseQ : houseQ.eq("visibility", "house");

  let channelQ = admin
    .from("rey_memories")
    .select("summary, origin")
    .eq("scope", "channel")
    .eq("channel_id", channelId)
    .order("created_at", { ascending: false })
    .limit(10);
  channelQ = isFounder ? channelQ : channelQ.eq("visibility", "house");

  const [{ data: house }, { data: channel }] = await Promise.all([houseQ, channelQ]);
  const lines = [...(house ?? []), ...(channel ?? [])].map(
    (m) => `- [${m.origin === "auto" ? "auto" : "founder"}] ${m.summary}`,
  );
  if (!lines.length) return "";
  return "LONG-TERM MEMORY (Founder + auto-extracted facts, may be incomplete):\n" + lines.join("\n");
}