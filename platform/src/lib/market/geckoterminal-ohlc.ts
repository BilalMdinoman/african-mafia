import type { OhlcBar } from "@/lib/wire/types";

export type WireChartTf = "5M" | "15M" | "1H" | "4H" | "1D";

const TF_CONFIG: Record<
  WireChartTf,
  { path: "minute" | "hour" | "day"; aggregate: number; limit: number }
> = {
  "5M": { path: "minute", aggregate: 5, limit: 48 },
  "15M": { path: "minute", aggregate: 15, limit: 48 },
  "1H": { path: "hour", aggregate: 1, limit: 48 },
  "4H": { path: "hour", aggregate: 4, limit: 48 },
  "1D": { path: "day", aggregate: 1, limit: 45 },
};

type OhlcvRow = [number, number, number, number, number, number];

function labelForBar(tf: WireChartTf, unixSec: number, index: number): string {
  if (tf === "1D") {
    const d = new Date(unixSec * 1000);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  const d = new Date(unixSec * 1000);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function toBars(tf: WireChartTf, list: OhlcvRow[]): OhlcBar[] {
  const chronological = [...list].reverse();
  return chronological.map((row, i) => {
    const [unix, o, h, l, c, v] = row;
    return {
      t: i,
      o,
      h,
      l,
      c,
      v,
      label: labelForBar(tf, unix, i),
    };
  });
}

export async function resolveGeckoPoolAddress(mint: string, pairHint?: string | null): Promise<string | null> {
  if (pairHint?.trim()) return pairHint.trim();
  const res = await fetch(
    `https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/pools?page=1`,
    { headers: { Accept: "application/json" }, next: { revalidate: 300 } },
  );
  if (!res.ok) return null;
  const json = (await res.json()) as {
    data?: { attributes?: { address?: string }; id?: string }[];
  };
  const first = json.data?.[0];
  if (!first) return null;
  return first.attributes?.address ?? first.id?.replace(/^solana_/, "") ?? null;
}

export async function fetchGeckoOhlcvForPool(
  poolAddress: string,
  tf: WireChartTf,
): Promise<OhlcBar[]> {
  const cfg = TF_CONFIG[tf];
  const url = `https://api.geckoterminal.com/api/v2/networks/solana/pools/${poolAddress}/ohlcv/${cfg.path}?aggregate=${cfg.aggregate}&limit=${cfg.limit}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: tf === "5M" ? 60 : 120 },
  });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    data?: { attributes?: { ohlcv_list?: OhlcvRow[] } };
  };
  const list = json.data?.attributes?.ohlcv_list ?? [];
  if (!list.length) return [];
  return toBars(tf, list);
}

export async function fetchLiveWireCharts(
  mint: string,
  pairHint?: string | null,
): Promise<{ series: Record<WireChartTf, OhlcBar[]>; poolAddress: string | null; live: boolean }> {
  const poolAddress = await resolveGeckoPoolAddress(mint, pairHint);
  if (!poolAddress) {
    return {
      live: false,
      poolAddress: null,
      series: { "5M": [], "15M": [], "1H": [], "4H": [], "1D": [] },
    };
  }

  const tfs = Object.keys(TF_CONFIG) as WireChartTf[];
  const chunks = await Promise.all(
    tfs.map(async (tf) => [tf, await fetchGeckoOhlcvForPool(poolAddress, tf)] as const),
  );
  const series = Object.fromEntries(chunks) as Record<WireChartTf, OhlcBar[]>;
  const live = chunks.some(([, bars]) => bars.length > 0);
  return { series, poolAddress, live };
}