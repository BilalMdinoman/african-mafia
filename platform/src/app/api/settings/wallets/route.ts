import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("member_wallets")
    .select("id, label, pubkey, monitoring_paused, last_sync_at, is_primary")
    .eq("user_id", user.id)
    .order("created_at");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ wallets: data ?? [] });
}

const postSchema = z.object({
  label: z.string().min(1).max(40),
  pubkey: z.string().min(32).max(64),
  primary: z.boolean().optional(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const { data: existing } = await supabase
    .from("member_wallets")
    .select("id")
    .eq("user_id", user.id);

  const shouldBePrimary = parsed.data.primary ?? (existing?.length ?? 0) === 0;

  if (shouldBePrimary) {
    await supabase.from("member_wallets").update({ is_primary: false }).eq("user_id", user.id);
  }

  const { error } = await supabase.from("member_wallets").upsert(
    {
      user_id: user.id,
      label: parsed.data.label,
      pubkey: parsed.data.pubkey.trim(),
      is_primary: shouldBePrimary,
      last_sync_at: new Date().toISOString(),
    },
    { onConflict: "user_id,pubkey" },
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

const patchSchema = z.object({
  walletId: z.string().uuid(),
  primary: z.literal(true),
});

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const { data: wallet } = await supabase
    .from("member_wallets")
    .select("id")
    .eq("id", parsed.data.walletId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!wallet) return NextResponse.json({ error: "Wallet not found" }, { status: 404 });

  await supabase.from("member_wallets").update({ is_primary: false }).eq("user_id", user.id);
  const { error } = await supabase
    .from("member_wallets")
    .update({ is_primary: true, last_sync_at: new Date().toISOString() })
    .eq("id", parsed.data.walletId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}