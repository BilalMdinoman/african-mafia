export type OhlcBar = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  label: string;
};

export type WireRecentTrade = {
  id: string;
  time: string;
  type: "BUY" | "SELL";
  usd: string;
  sol: string;
  maker: string;
};

export type TokenRow = {
  id: string;
  symbol: string;
  name: string;
  mcap: string;
  liquidity: string;
  grade: "A" | "B" | "C" | "D";
  desk: "BUY" | "WATCH" | "PASS";
  change: string;
};

export type WireToken = TokenRow & {
  mint: string;
  priceUsd: string;
  volume24h: string;
  fdv: string;
  holders: string;
  top10Pct: string;
  buyCount: number;
  sellCount: number;
  buyVolPct: number;
  sparkline: number[];
  aiBrief: string;
  gradeNote: string;
  logoUrl?: string;
  poolDex: string;
  change5m: string;
  change1h: string;
  change6h: string;
  mintAuthDisabled: boolean;
  freezeAuthDisabled: boolean;
  lpLockedPct: string;
  /** When true, chart/trades are illustrative anchors from live price */
  marketAnchored?: boolean;
  /** Solana pool for live OHLC (Dex / GeckoTerminal) */
  pairAddress?: string;
};