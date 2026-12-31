import type { DisplayCurrency, FxQuote, MoneyUsd } from "./types";

const FRANKFURTER = "https://api.frankfurter.app/latest?from=USD&to=NGN";

let cached: FxQuote | null = null;
const CACHE_MS = 15 * 60 * 1000;

export async function fetchUsdNgnRate(): Promise<FxQuote> {
  if (cached && Date.now() - new Date(cached.fetchedAt).getTime() < CACHE_MS) {
    return cached;
  }
  try {
    const res = await fetch(FRANKFURTER, { next: { revalidate: 900 } });
    if (!res.ok) throw new Error("FX unavailable");
    const json = (await res.json()) as { rates?: { NGN?: number } };
    const rate = json.rates?.NGN;
    if (!rate || rate <= 0) throw new Error("Invalid rate");
    cached = {
      base: "USD",
      quote: "NGN",
      rate,
      provider: "Frankfurter (ECB reference)",
      fetchedAt: new Date().toISOString(),
    };
    return cached;
  } catch {
    return {
      base: "USD",
      quote: "NGN",
      rate: 0,
      provider: "Frankfurter",
      fetchedAt: new Date().toISOString(),
      unavailable: true,
    };
  }
}

export function formatMoney(
  amountUsd: MoneyUsd,
  currency: DisplayCurrency,
  fx: FxQuote,
  opts?: { signed?: boolean; unavailable?: boolean },
): string {
  if (opts?.unavailable || (currency === "NGN" && fx.unavailable)) return "—";
  const signed = opts?.signed ?? false;
  let value = amountUsd;
  let symbol = "$";
  if (currency === "NGN") {
    value = amountUsd * fx.rate;
    symbol = "₦";
  }
  const abs = Math.abs(value);
  const formatted =
    abs >= 1_000_000
      ? `${symbol}${(abs / 1_000_000).toFixed(2)}M`
      : abs >= 10_000
        ? `${symbol}${Math.round(abs).toLocaleString()}`
        : `${symbol}${abs.toFixed(2)}`;
  if (signed && value > 0) return `+${formatted}`;
  if (signed && value < 0) return `-${formatted}`;
  return formatted;
}

export function formatPriceUsd(amountUsd: MoneyUsd, currency: DisplayCurrency, fx: FxQuote): string {
  if (currency === "NGN" && fx.unavailable) return "—";
  if (currency === "USD") return `$${amountUsd.toFixed(amountUsd < 0.01 ? 6 : 4)}`;
  return `₦${(amountUsd * fx.rate).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}