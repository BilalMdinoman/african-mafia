import type { BagmanLedgerPayload, ClosedTrade, OpenPosition } from "./types";

export function filterLedgerScope(
  ledger: BagmanLedgerPayload,
  scope: "organisation" | "personal",
): { positions: OpenPosition[]; closed: ClosedTrade[] } {
  if (scope === "personal") {
    const current = ledger.currentMemberId;
    return {
      positions: ledger.positions.filter((p) => p.memberId === current),
      closed: ledger.closedTrades.filter((t) => t.memberId === current),
    };
  }
  return {
    positions: ledger.positions.filter((p) => p.orgShare),
    closed: ledger.closedTrades.filter((t) => t.orgShare),
  };
}