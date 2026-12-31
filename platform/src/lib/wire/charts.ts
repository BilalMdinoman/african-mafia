import type { OhlcBar, WireRecentTrade, WireToken } from "@/lib/wire/types";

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