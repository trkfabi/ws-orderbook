import { createSelector } from "reselect";
import { RootState } from "../../store/rootReducer";
import { OrderBookEntry, OrderBookLevel } from "./orderbook.types";

const MAX_ROWS = 25;

const selectOrderBookState = (state: RootState) => state.orderbook;
const selectBidsBook = (state: RootState) => state.orderbook.bids;
const selectAsksBook = (state: RootState) => state.orderbook.asks;

export const selectViewMode = createSelector(
  selectOrderBookState,
  (ob) => ob.viewMode,
);
export const selectPrecision = createSelector(
  selectOrderBookState,
  (ob) => ob.precision,
);
export const selectConnected = createSelector(
  selectOrderBookState,
  (ob) => ob.connected,
);
export const selectIsLoading = createSelector(
  selectOrderBookState,
  (ob) => ob.isLoading,
);

function maxEntryTotal(entries: OrderBookEntry[]): number {
  if (!entries.length) return 0;
  return entries.reduce((max, e) => (e.total > max ? e.total : max), 0);
}

function toVisibleEntries(
  book: Record<number, OrderBookLevel>,
  compareFn: (a: OrderBookLevel, b: OrderBookLevel) => number,
  displayReverse = false,
): OrderBookEntry[] {
  const sorted = Object.values(book).sort(compareFn).slice(0, MAX_ROWS);

  let cumulative = 0;
  const withTotals = sorted.map((level) => {
    cumulative += level.amount;
    return { ...level, total: cumulative };
  });

  return displayReverse ? [...withTotals].reverse() : withTotals;
}

export const selectVisibleBids = createSelector(selectBidsBook, (bids) =>
  toVisibleEntries(bids, (a, b) => b.price - a.price),
);

export const selectVisibleAsks = createSelector(selectAsksBook, (asks) =>
  toVisibleEntries(asks, (a, b) => a.price - b.price, true),
);

export const selectMaxTotal = createSelector(
  selectVisibleBids,
  selectVisibleAsks,
  (bids, asks) => Math.max(maxEntryTotal(bids), maxEntryTotal(asks)),
);

export const selectSpread = createSelector(
  selectVisibleBids,
  selectVisibleAsks,
  (bids, asks): number | null => {
    if (!bids.length || !asks.length) return null;
    return asks[asks.length - 1].price - bids[0].price;
  },
);

export const selectMidPrice = createSelector(
  selectVisibleBids,
  selectVisibleAsks,
  (bids, asks): number | null => {
    if (!bids.length || !asks.length) return null;
    return (bids[0].price + asks[asks.length - 1].price) / 2;
  },
);

export const selectBidAskRatio = createSelector(
  selectVisibleBids,
  selectVisibleAsks,
  (bids, asks) => {
    const totalBid = bids.reduce((acc, e) => acc + e.amount, 0);
    const totalAsk = asks.reduce((acc, e) => acc + e.amount, 0);
    const total = totalBid + totalAsk;
    if (total === 0) return { bid: 50, ask: 50 };
    return {
      bid: Math.round((totalBid / total) * 100),
      ask: Math.round((totalAsk / total) * 100),
    };
  },
);
