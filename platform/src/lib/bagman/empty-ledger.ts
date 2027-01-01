import type { BagmanLedgerPayload } from "./types";

const deskRisk = {
  status: "NOT_CONFIGURED" as const,
  message: "Desk risk rules are not configured yet. Status will evaluate once limits are set in admin.",
};

export function getEmptyLedger(currentMemberId: string): BagmanLedgerPayload {
  return {
    source: "database",
    currentMemberId,
    positions: [],
    closedTrades: [],
    chartSeries: [],
    deskRisk,
  };
}