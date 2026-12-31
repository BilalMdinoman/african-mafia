export type DisplayCurrency = "NGN" | "USD";

export type BagmanScope = "organisation" | "personal";

export type VerificationStatus =
  | "ON_CHAIN_VERIFIED"
  | "PARTIALLY_VERIFIED"
  | "MANUALLY_REPORTED";

export type DeskRiskStatus =
  | "CLEAR"
  | "WARNING"
  | "BREACH"
  | "NOT_CONFIGURED"
  | "DATA_UNAVAILABLE";

export type PositionStatus = "OPEN" | "PARTIAL" | "CLOSED";

export type PositionEventKind = "BUY" | "SELL" | "TRANSFER";

export type MoneyUsd = number;

export type PositionEvent = {
  id: string;
  kind: PositionEventKind;
  qty: number;
  priceUsd: MoneyUsd;
  feeUsd: MoneyUsd;
  txSignature?: string;
  explorerUrl?: string;
  at: string;
};

export type OpenPosition = {
  id: string;
  memberId: string;
  memberLabel: string;
  tokenName: string;
  ticker: string;
  mint: string;
  pair: string;
  side: "LONG" | "SHORT";
  status: PositionStatus;
  sizeNative: string;
  qtyTotal: number;
  qtyRemaining: number;
  entryPriceUsd: MoneyUsd;
  markPriceUsd: MoneyUsd;
  costBasisUsd: MoneyUsd;
  remainingCostBasisUsd: MoneyUsd;
  realisedPnlUsd: MoneyUsd;
  feesUsd: MoneyUsd;
  verification: VerificationStatus;
  orgShare: boolean;
  walletPubkey: string;
  openedAt: string;
  stopNote?: string;
  tradeNotes?: string;
  events: PositionEvent[];
  markUpdatedAt?: string;
};

export type ClosedTrade = {
  id: string;
  memberId: string;
  memberLabel: string;
  orgShare: boolean;
  ticker: string;
  tokenName: string;
  mint: string;
  entryPriceUsd: MoneyUsd;
  exitPriceUsd: MoneyUsd;
  qty: number;
  realisedPnlUsd: MoneyUsd;
  feesUsd: MoneyUsd;
  roiPct: number;
  closedAt: string;
  verification: VerificationStatus;
  events: PositionEvent[];
  tradeNotes?: string;
};

export type DeskRiskState = {
  status: DeskRiskStatus;
  message: string;
  evaluatedAt?: string;
};

export type PerformanceMetrics = {
  openPositions: number;
  realisedPnlUsd: MoneyUsd;
  unrealisedPnlUsd: MoneyUsd | null;
  winRatePct: number | null;
  winRateEligibleCount: number;
  deskRisk: DeskRiskState;
};

export type ChartPoint = { at: string; cumulativeRealisedUsd: MoneyUsd };

export type FxQuote = {
  base: "USD";
  quote: "NGN";
  rate: number;
  provider: string;
  fetchedAt: string;
  unavailable?: boolean;
};

export type BagmanLedgerPayload = {
  source: "database" | "demonstration";
  currentMemberId: string;
  positions: OpenPosition[];
  closedTrades: ClosedTrade[];
  chartSeries: ChartPoint[];
  deskRisk: DeskRiskState;
};