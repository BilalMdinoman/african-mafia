import type { WireRecentTrade } from "@/lib/wire/types";

type GeckoTradeRow = {
  attributes?: {
    block_timestamp?: string;
    kind?: string;
    tx_from_address?: string;
    volume_in_usd?: string;
    from_token_amount?: string;
    to_token_amount?: string;
    from_token_address?: string;
    to_token_address?: string;
  };
};

function shorten(addr: string) {
  if (addr.length < 12) return addr;
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

function timeLabel(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
}

const SOL_MINT = "So11111111111111111111111111111111111111112";

export async function fetchGeckoPoolTrades(
  poolAddress: string,
  limit = 20,
): Promise<WireRecentTrade[]> {
  const url = `https://api.geckoterminal.com/api/v2/networks/solana/pools/${poolAddress}/trades?limit=${limit}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 15 },
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { data?: GeckoTradeRow[] };
  const rows = json.data ?? [];

  return rows.map((row, i) => {
    const a = row.attributes ?? {};
    const kind = (a.kind ?? "buy").toLowerCase();
    const isBuy = kind === "buy";
    const usdVal = a.volume_in_usd ? parseFloat(a.volume_in_usd) : 0;
    let solVal = 0;
    if (a.from_token_address === SOL_MINT && a.from_token_amount) {
      solVal = parseFloat(a.from_token_amount);
    } else if (a.to_token_address === SOL_MINT && a.to_token_amount) {
      solVal = parseFloat(a.to_token_amount);
    }
    return {
      id: `gecko-${poolAddress}-${i}-${a.block_timestamp ?? i}`,
      time: timeLabel(a.block_timestamp ?? new Date().toISOString()),
      type: isBuy ? "BUY" : "SELL",
      usd: `$${usdVal < 1 ? usdVal.toFixed(2) : Math.round(usdVal).toLocaleString()}`,
      sol: solVal ? solVal.toFixed(3) : "—",
      maker: shorten(a.tx_from_address ?? "unknown"),
    };
  });
}