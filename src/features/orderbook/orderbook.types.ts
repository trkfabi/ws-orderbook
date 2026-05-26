export type OrderBookLevel = {
  price: number;
  count: number;
  amount: number;
};

export type OrderBookEntry = OrderBookLevel & {
  total: number;
};

export type OrderBookSide = "bids" | "asks";

export type ViewMode = "dual" | "bids" | "asks";

// P0 a P4 son los niveles de precisión que ofrece Bitfinex
// P0 = más detalle (precios exactos), P4 = más agregado (agrupa rangos amplios)
export type Precision = "P0" | "P1" | "P2" | "P3" | "P4";

export type OrderBookState = {
  bids: Record<number, OrderBookLevel>;
  asks: Record<number, OrderBookLevel>;
  viewMode: ViewMode;
  precision: Precision;
  connected: boolean;
  isLoading: boolean;
};

export type WsEventConnected = { type: "CONNECTED" };
export type WsEventError = { type: "ERROR" };

export type WsEventMessage = {
  type: "MESSAGE";
  payload:
    | { event: "subscribed"; chanId: number }
    | { event: "error"; msg: string }
    | [number, "hb"]
    | [number, number[][]] // snapshot
    | [number, [number, number, number]]; // single update
};

export type WsChannelEvent = WsEventConnected | WsEventError | WsEventMessage;

export type PrecisionOption = {
  label: string;
  value: Precision;
};
export const PRECISION_OPTIONS: PrecisionOption[] = [
  { label: "1", value: "P0" },
  { label: "10", value: "P1" },
  { label: "100", value: "P2" },
  { label: "1000", value: "P3" },
  { label: "10000", value: "P4" },
];
