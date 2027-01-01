import { createClient } from "@/lib/supabase/server";
import { fetchDexMarketByMint } from "@/lib/market/dexscreener";
import {
  fetchRecentSignatures,
  fetchSplHoldings,
  fetchSolBalanceLamports,
} from "@/lib/solana/rpc";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  let pubkey = url.searchParams.get("pubkey");

  if (!pubkey) {
    const { data: wallet } = await supabase
      .from("member_wallets")
      .select("pubkey")
      .eq("user_id", user.id)
      .order("is_primary", { ascending: false })
      .limit(1)
      .maybeSingle();
    pubkey = wallet?.pubkey ?? null;
  }

  if (!pubkey) {
    return NextResponse.json({ error: "No wallet connected" }, { status: 404 });
  }

  const { data: owned } = await supabase
    .from("member_wallets")
    .select("id")
    .eq("user_id", user.id)
    .eq("pubkey", pubkey)
    .maybeSingle();

  if (!owned) {
    return NextResponse.json({ error: "Wallet not linked to your account" }, { status: 403 });
  }

  try {
    const [lamports, holdings, signatures] = await Promise.all([
      fetchSolBalanceLamports(pubkey),
      fetchSplHoldings(pubkey),
      fetchRecentSignatures(pubkey, 24),
    ]);
    const notable = holdings
      .filter((h) => (h.uiAmount ?? 0) > 0)
      .sort((a, b) => (b.uiAmount ?? 0) - (a.uiAmount ?? 0))
      .slice(0, 24);

    const tokens = await Promise.all(
      notable.map(async (h) => {
        const market = await fetchDexMarketByMint(h.mint).catch(() => null);
        const price = market?.priceUsd ?? null;
        const ui = h.uiAmount ?? 0;
        return {
          mint: h.mint,
          symbol: market ? h.mint.slice(0, 6) : h.mint.slice(0, 8),
          uiAmount: ui,
          priceUsd: price,
          valueUsd: price != null ? price * ui : null,
        };
      }),
    );

    const transactions = signatures.map((s) => ({
      signature: s.signature,
      slot: s.slot,
      blockTime: s.blockTime,
      ok: s.err == null,
      memo: s.memo,
      explorer: `https://solscan.io/tx/${s.signature}`,
    }));

    const { data: walletRow } = await supabase
      .from("member_wallets")
      .select("label")
      .eq("user_id", user.id)
      .eq("pubkey", pubkey)
      .maybeSingle();

    return NextResponse.json({
      pubkey,
      label: walletRow?.label ?? null,
      sol: lamports / 1_000_000_000,
      lamports,
      tokens,
      transactions,
      fetchedAt: new Date().toISOString(),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not read wallet" },
      { status: 502 },
    );
  }
}