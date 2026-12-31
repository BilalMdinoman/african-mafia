import type {
  ClosedTrade,
  DeskRiskState,
  OpenPosition,
  PerformanceMetrics,
} from "./types";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export function countOpenPositions(positions: OpenPosition[]): number {
  return positions.filter((p) => p.status === "OPEN" || p.status === "PARTIAL").length;
}

export function realisedPnlUsd(
  closed: ClosedTrade[],
  openWithPartials: OpenPosition[],
  sinceMs?: number,
): number {
  const since = sinceMs ?? Date.now() - THIRTY_DAYS_MS;
  const fromClosed = closed
    .filter((t) => new Date(t.closedAt).getTime() >= since)
    .reduce((s, t) => s + t.realisedPnlUsd, 0);
  const fromPartials = openWithPartials.reduce((s, p) => s + p.realisedPnlUsd, 0);
  return fromClosed + fromPartials;
}

export function unrealisedPnlUsd(positions: OpenPosition[]): number | null {
  const open = positions.filter(
    (p) => (p.status === "OPEN" || p.status === "PARTIAL") && p.qtyRemaining > 0,
  );
  if (open.length === 0) return 0;
  if (open.some((p) => !p.markPriceUsd || !p.remainingCostBasisUsd)) return null;
  return open.reduce((s, p) => {
    const market = p.markPriceUsd * p.qtyRemaining;
    const cost = p.remainingCostBasisUsd;
    const feesEst = p.feesUsd * (p.qtyRemaining / Math.max(p.qtyTotal, 1)) * 0.1;
    return s + (market - cost - feesEst);
  }, 0);
}

export function winRate(closed: ClosedTrade[]): {
  pct: number | null;
  eligible: number;
} {
  const eligible = closed.filter((t) => t.verification !== "MANUALLY_REPORTED" || t.realisedPnlUsd !== 0);
  const verified = eligible.filter((t) => t.verification !== "MANUALLY_REPORTED");
  const pool = verified.length > 0 ? verified : eligible;
  if (pool.length === 0) return { pct: null, eligible: 0 };
  const wins = pool.filter((t) => t.realisedPnlUsd > 0).length;
  return { pct: (wins / pool.length) * 100, eligible: pool.length };
}

export function buildMetrics(
  positions: OpenPosition[],
  closed: ClosedTrade[],
  deskRisk: DeskRiskState,
): PerformanceMetrics {
  const { pct, eligible } = winRate(closed);
  return {
    openPositions: countOpenPositions(positions),
    realisedPnlUsd: realisedPnlUsd(closed, positions),
    unrealisedPnlUsd: unrealisedPnlUsd(positions),
    winRatePct: pct,
    winRateEligibleCount: eligible,
    deskRisk,
  };
}

export function cumulativeRealisedSeries(
  closed: ClosedTrade[],
  partialRealised: OpenPosition[],
): { at: string; cumulativeRealisedUsd: number }[] {
  const events: { at: string; delta: number }[] = [];
  for (const t of closed) {
    events.push({ at: t.closedAt, delta: t.realisedPnlUsd });
  }
  for (const p of partialRealised) {
    if (p.realisedPnlUsd !== 0) {
      events.push({ at: p.openedAt, delta: p.realisedPnlUsd });
    }
  }
  events.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  let cum = 0;
  return events.map((e) => {
    cum += e.delta;
    return { at: e.at, cumulativeRealisedUsd: cum };
  });
}