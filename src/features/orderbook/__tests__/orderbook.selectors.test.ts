import {
  selectBidAskRatio,
  selectMaxTotal,
  selectSpread,
  selectVisibleAsks,
  selectVisibleBids,
} from "../orderbook.selectors";
import type { RootState } from "../../../store/rootReducer";
import type { OrderBookLevel } from "../orderbook.types";

function levelsToRecord(levels: OrderBookLevel[]): Record<number, OrderBookLevel> {
  return Object.fromEntries(levels.map((l) => [l.price, l]));
}

function makeState(partial: Partial<RootState["orderbook"]>): RootState {
  return {
    orderbook: {
      bids: {},
      asks: {},
      viewMode: "dual",
      precision: "P0",
      connected: true,
      isLoading: false,
      ...partial,
    },
  } as RootState;
}

describe("orderbook selectors", () => {
  test("selectBidAskRatio computes bid/ask percentages", () => {
    const state = makeState({
      bids: levelsToRecord([
        { price: 100, count: 1, amount: 2 },
        { price: 99, count: 1, amount: 1 },
      ]),
      asks: levelsToRecord([{ price: 101, count: 1, amount: 1 }]),
    });

    expect(selectBidAskRatio(state)).toEqual({ bid: 75, ask: 25 });
  });

  test("selectSpread returns bestAsk - bestBid", () => {
    const state = makeState({
      bids: levelsToRecord([{ price: 100, count: 1, amount: 1 }]),
      asks: levelsToRecord([{ price: 101, count: 1, amount: 1 }]),
    });

    expect(selectSpread(state)).toBe(1);
  });

  test("selectSpread returns null when missing side", () => {
    const state = makeState({
      bids: levelsToRecord([{ price: 100, count: 1, amount: 1 }]),
      asks: {},
    });

    expect(selectSpread(state)).toBeNull();
  });

  test("selectVisibleBids returns descending prices", () => {
    const state = makeState({
      bids: levelsToRecord([
        { price: 99, count: 1, amount: 1 },
        { price: 101, count: 1, amount: 1 },
        { price: 100, count: 1, amount: 1 },
      ]),
    });

    expect(selectVisibleBids(state).map((e) => e.price)).toEqual([101, 100, 99]);
  });

  test("selectMaxTotal uses max cumulative across visible asks after display reverse", () => {
    const state = makeState({
      bids: levelsToRecord([{ price: 100, count: 1, amount: 1 }]),
      asks: levelsToRecord([
        { price: 101, count: 1, amount: 1 },
        { price: 102, count: 1, amount: 2 },
        { price: 103, count: 1, amount: 3 },
      ]),
    });

    expect(selectMaxTotal(state)).toBe(6);
  });

  test("selectVisibleAsks puts best ask at end for display near mid", () => {
    const state = makeState({
      asks: levelsToRecord([
        { price: 103, count: 1, amount: 1 },
        { price: 101, count: 1, amount: 1 },
        { price: 102, count: 1, amount: 1 },
      ]),
    });

    const visible = selectVisibleAsks(state);
    expect(visible.map((e) => e.price)).toEqual([103, 102, 101]);
    expect(visible[visible.length - 1].price).toBe(101);
  });
});
