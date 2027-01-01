import type { ReyProvider } from "@/lib/cult/rey-model";

/** Rough USD estimate for monitoring (not billing truth). */
export function estimateTokenCount(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export function estimateReyCostUsd(
  provider: ReyProvider,
  inputTokens: number,
  outputTokens: number,
): number {
  if (provider === "none") return 0;
  const inM = inputTokens / 1_000_000;
  const outM = outputTokens / 1_000_000;
  if (provider === "groq") {
    return inM * 0.29 + outM * 0.59;
  }
  return inM * 2 + outM * 10;
}