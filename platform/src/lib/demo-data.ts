export type FeedItem = {
  id: string;
  time: string;
  tag: string;
  body: string;
  tone?: "neutral" | "positive" | "caution" | "risk";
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
};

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

const DEX_LOGO = (mint: string) =>
  `https://dd.dexscreener.com/ds-data/tokens/solana/${mint}.png`;

function hashSeed(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function wireOhlc(
  base: number,
  drift: number,
  points: number,
  tfLabel: string,
): OhlcBar[] {
  const out: OhlcBar[] = [];
  let c = base;
  const seed = hashSeed(`${base}-${tfLabel}`);
  for (let i = 0; i < points; i++) {
    const wave = Math.sin((i + seed % 7) / 3.2) * 0.018;
    const noise = (((seed + i * 17) % 100) / 100 - 0.5) * 0.012;
    const o = c;
    c = c * (1 + drift + wave + noise);
    c = Math.max(base * 0.65, c);
    const wick = base * (0.004 + (i % 5) * 0.001);
    const h = Math.max(o, c) + wick;
    const l = Math.min(o, c) - wick;
    const hour = (4 + i * (tfLabel === "5M" ? 1 : tfLabel === "15M" ? 2 : 3)) % 24;
    const minute = (i * 7) % 60;
    const label =
      tfLabel === "1D"
        ? `${12 + (i % 6)}d`
        : `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    out.push({
      t: i,
      o,
      h,
      l,
      c,
      v: 18_000 + Math.abs(Math.cos(i / 2.8)) * 220_000 + (seed % 40_000),
      label,
    });
  }
  return out;
}

export type ChatMessage = {
  id: string;
  author: string;
  time: string;
  text: string;
};

export type TradeRow = {
  id: string;
  pair: string;
  side: "LONG" | "SHORT";
  size: string;
  entry: string;
  mark: string;
  pnl: string;
  pnlTone: "positive" | "risk" | "neutral";
};

export const DEMO_SOCIAL = {
  regime: { value: "RISK-ON", hint: "Breadth 68% · SOL +3.8% 24h", tone: "positive" as const },
  intake: { value: "LIVE", hint: "3 inquiries in queue", tone: "positive" as const },
  members: { value: "12", hint: "2 pending clearance review", tone: "neutral" as const },
  health: { value: "NOMINAL", hint: "API 42ms · DB ok · AI standby", tone: "positive" as const },
  feed: [
    {
      id: "f1",
      time: "04:12",
      tag: "CLEARANCE",
      body: "New inquiry from @delta_ops — Solana Desk focus.",
      tone: "caution",
    },
    {
      id: "f2",
      time: "03:58",
      tag: "NIGHT WIRE",
      body: "Agent surfaced $WIF variant — liquidity thin, grade C.",
      tone: "neutral",
    },
    {
      id: "f3",
      time: "03:41",
      tag: "MEMBER",
      body: "Operator #7 marked cleared — Social Club standing updated.",
      tone: "positive",
    },
    {
      id: "f4",
      time: "02:20",
      tag: "BAGMAN",
      body: "Desk closed micro-cap scalp +2.4R — logged to ledger.",
      tone: "positive",
    },
  ] satisfies FeedItem[],
};

export const DEMO_TOKENS: WireToken[] = [
  {
    id: "t1",
    symbol: "BONK",
    name: "Bonk",
    mcap: "$1.42B",
    liquidity: "$8.2M",
    grade: "B",
    desk: "WATCH",
    change: "+6.1%",
    mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    priceUsd: "$0.0000234",
    volume24h: "$42.8M",
    fdv: "$1.51B",
    holders: "682K",
    top10Pct: "34.2%",
    buyCount: 12480,
    sellCount: 10220,
    buyVolPct: 54,
    sparkline: [0.42, 0.45, 0.44, 0.48, 0.52, 0.55, 0.58, 0.62, 0.6, 0.65],
    logoUrl: DEX_LOGO("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"),
    poolDex: "Raydium",
    change5m: "+0.4%",
    change1h: "+1.8%",
    change6h: "+4.2%",
    mintAuthDisabled: true,
    freezeAuthDisabled: true,
    lpLockedPct: "100%",
    aiBrief:
      "Desk thesis: liquid meme beta with healthy Raydium depth. Size small — watch for profit-taking into SOL strength.",
    gradeNote: "Grade B — depth adequate on majors; holder dispersion acceptable for swing watch.",
  },
  {
    id: "t2",
    symbol: "JUP",
    name: "Jupiter",
    mcap: "$1.08B",
    liquidity: "$14.1M",
    grade: "A",
    desk: "BUY",
    change: "+2.4%",
    mint: "JUPyiwrYJFskUPDWyrZ3wM8K3mwumFoQgDjsQjdf9t",
    priceUsd: "$0.834",
    volume24h: "$118.2M",
    fdv: "$1.12B",
    holders: "412K",
    top10Pct: "28.5%",
    buyCount: 18940,
    sellCount: 14110,
    buyVolPct: 58,
    sparkline: [0.55, 0.56, 0.54, 0.57, 0.58, 0.59, 0.6, 0.61, 0.62, 0.63],
    logoUrl: DEX_LOGO("JUPyiwrYJFskUPDWyrZ3wM8K3mwumFoQgDjsQjdf9t"),
    poolDex: "Raydium",
    change5m: "+0.2%",
    change1h: "+0.9%",
    change6h: "+1.6%",
    mintAuthDisabled: true,
    freezeAuthDisabled: true,
    lpLockedPct: "100%",
    aiBrief:
      "Grok desk stance: primary Solana routing liquidity — prefer staggered entries on pullbacks; flagship BUY lane.",
    gradeNote: "Grade A — contract verified, deep pools, institutional-grade volume profile.",
  },
  {
    id: "t3",
    symbol: "MOB",
    name: "Moby AI",
    mcap: "$4.1M",
    liquidity: "$210K",
    grade: "D",
    desk: "PASS",
    change: "-18%",
    mint: "Moby9P9qvQK7vZ8mKz7bXEqR8pT4WnHjK9sLm2QpRt3Vx",
    priceUsd: "$0.0041",
    volume24h: "$1.9M",
    fdv: "$4.6M",
    holders: "8.2K",
    top10Pct: "61.4%",
    buyCount: 920,
    sellCount: 2840,
    buyVolPct: 32,
    sparkline: [0.85, 0.8, 0.78, 0.72, 0.68, 0.55, 0.5, 0.48, 0.42, 0.38],
    poolDex: "Raydium",
    change5m: "-2.1%",
    change1h: "-6.4%",
    change6h: "-14%",
    mintAuthDisabled: false,
    freezeAuthDisabled: true,
    lpLockedPct: "42%",
    aiBrief:
      "Desk flags synthetic holder clustering and thin exit liquidity. PASS — no Bagman flag unless depth doubles.",
    gradeNote: "Grade D — top-heavy wallets, slippage risk on size, deteriorating 24h flow.",
  },
  {
    id: "t4",
    symbol: "PYTH",
    name: "Pyth Network",
    mcap: "$892M",
    liquidity: "$6.7M",
    grade: "A",
    desk: "WATCH",
    change: "+0.8%",
    mint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eRAQvaB3",
    priceUsd: "$0.312",
    volume24h: "$24.6M",
    fdv: "$3.1B",
    holders: "198K",
    top10Pct: "31.0%",
    buyCount: 6420,
    sellCount: 5980,
    buyVolPct: 51,
    sparkline: [0.5, 0.51, 0.49, 0.5, 0.52, 0.51, 0.53, 0.52, 0.54, 0.55],
    logoUrl: DEX_LOGO("HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eRAQvaB3"),
    poolDex: "Raydium",
    change5m: "+0.1%",
    change1h: "+0.3%",
    change6h: "+0.5%",
    mintAuthDisabled: true,
    freezeAuthDisabled: true,
    lpLockedPct: "100%",
    aiBrief:
      "Oracle infra name — desk WATCH for macro beta; enter only on volume expansion above $40M 24h.",
    gradeNote: "Grade A — fundamentals solid; stance WATCH pending regime confirmation.",
  },
  {
    id: "t5",
    symbol: "NUIT",
    name: "Nuit",
    mcap: "$2.3M",
    liquidity: "$88K",
    grade: "C",
    desk: "WATCH",
    change: "+41%",
    mint: "Nuit7kLm2xP9vQ4wR8sT1yU3zA5bC6dE7fG8hJ9kL0mN",
    priceUsd: "$0.0023",
    volume24h: "$3.4M",
    fdv: "$2.8M",
    holders: "4.1K",
    top10Pct: "48.9%",
    buyCount: 4120,
    sellCount: 1980,
    buyVolPct: 67,
    sparkline: [0.3, 0.35, 0.38, 0.42, 0.5, 0.55, 0.62, 0.7, 0.78, 0.88],
    poolDex: "Raydium",
    change5m: "+3.8%",
    change1h: "+12%",
    change6h: "+28%",
    mintAuthDisabled: true,
    freezeAuthDisabled: true,
    lpLockedPct: "78%",
    aiBrief:
      "High velocity micro-cap — WATCH above $3.2M mcap gate per house risk. Grok notes aggressive social momentum, thin books.",
    gradeNote: "Grade C — acceptable for scout size only; liquidity fails house default until mcap threshold.",
  },
];

export function wireTokenOhlc(
  token: WireToken,
): Record<"5M" | "15M" | "1H" | "4H" | "1D", OhlcBar[]> {
  const base = parseFloat(token.priceUsd.replace(/[$,]/g, "")) || 1;
  const up = token.change.startsWith("+");
  const drift = up ? 0.0008 : -0.0012;
  return {
    "5M": wireOhlc(base, drift * 2.4, 36, "5M"),
    "15M": wireOhlc(base, drift * 2.0, 40, "15M"),
    "1H": wireOhlc(base, drift * 1.3, 44, "1H"),
    "4H": wireOhlc(base, drift * 0.9, 48, "4H"),
    "1D": wireOhlc(base, drift * 0.4, 52, "1D"),
  };
}

const MAKERS = [
  "7xKp…9a2F",
  "B3nQ…4mK1",
  "9vRt…xP7c",
  "Mk8w…2LnQ",
  "4HsD…8fZe",
  "Qm1k…Vb3T",
  "8NwP…6jRd",
];

export function wireRecentTrades(token: WireToken): WireRecentTrade[] {
  const seed = hashSeed(token.symbol);
  const rows: WireRecentTrade[] = [];
  for (let i = 0; i < 14; i++) {
    const isBuy = (seed + i * 13) % 10 < (token.buyVolPct > 50 ? 6 : 4);
    const usdVal = 120 + ((seed + i * 41) % 4800);
    const solVal = usdVal / 198;
    const mins = (i * 2 + (seed % 5)) % 59;
    const secs = (i * 11 + seed) % 60;
    rows.push({
      id: `${token.id}-tx-${i}`,
      time: `${String(3 + Math.floor(i / 8)).padStart(2, "0")}:${String(58 - mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
      type: isBuy ? "BUY" : "SELL",
      usd: `$${usdVal.toLocaleString()}`,
      sol: `${solVal.toFixed(3)}`,
      maker: MAKERS[(seed + i) % MAKERS.length]!,
    });
  }
  return rows;
}

export const DEMO_MESSAGES: ChatMessage[] = [
  {
    id: "m1",
    author: "LAG · K",
    time: "04:08",
    text: "Wire pushed three new mints. Only JUP passes liquidity gate.",
  },
  {
    id: "m2",
    author: "NBO · S",
    time: "04:02",
    text: "Keeping size small until regime confirms. No hero entries.",
  },
  {
    id: "m3",
    author: "DXB · M",
    time: "03:51",
    text: "MOB flagged — holder cluster looks synthetic. Pass.",
  },
  {
    id: "m4",
    author: "YOU",
    time: "03:44",
    text: "Copy. Bagman updated. Watching NUIT only above $3.2M mcap.",
  },
];

export const DEMO_BAGMAN = {
  openPositions: "2",
  pnl30d: "+₦840,000",
  risk: { value: "CLEAR", tone: "positive" as const },
  trades: [
    {
      id: "tr1",
      pair: "JUP/SOL",
      side: "LONG",
      size: "4.2 SOL",
      entry: "$0.812",
      mark: "$0.834",
      pnl: "+2.7%",
      pnlTone: "positive",
    },
    {
      id: "tr2",
      pair: "BONK/SOL",
      side: "LONG",
      size: "1.1 SOL",
      entry: "$0.000021",
      mark: "$0.000020",
      pnl: "-4.8%",
      pnlTone: "risk",
    },
    {
      id: "tr3",
      pair: "WIF/SOL",
      side: "LONG",
      size: "2.0 SOL",
      entry: "$1.62",
      mark: "$1.71",
      pnl: "+5.6%",
      pnlTone: "positive",
    },
  ] satisfies TradeRow[],
};