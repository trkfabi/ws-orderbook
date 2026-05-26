import reducer, { applyLevels, replaceBook } from "../orderbook.slice";

function bidPrices(state: ReturnType<typeof reducer>): number[] {
  return Object.values(state.bids)
    .map((b) => b.price)
    .sort((a, b) => b - a);
}

function askPrices(state: ReturnType<typeof reducer>): number[] {
  return Object.values(state.asks)
    .map((a) => a.price)
    .sort((a, b) => a - b);
}

describe("orderbook slice applyLevels", () => {
  test("stores bid levels by price key", () => {
    let state = reducer(undefined, { type: "init" });

    state = reducer(
      state,
      applyLevels([
        { side: "bids", level: { price: 100, count: 1, amount: 1 } },
        { side: "bids", level: { price: 101, count: 1, amount: 1 } },
      ]),
    );

    expect(bidPrices(state)).toEqual([101, 100]);
  });

  test("stores ask levels by price key", () => {
    let state = reducer(undefined, { type: "init" });

    state = reducer(
      state,
      applyLevels([
        { side: "asks", level: { price: 101, count: 1, amount: 1 } },
        { side: "asks", level: { price: 100, count: 1, amount: 1 } },
      ]),
    );

    expect(askPrices(state)).toEqual([100, 101]);
  });

  test("updates an existing price level", () => {
    let state = reducer(undefined, { type: "init" });

    state = reducer(
      state,
      applyLevels([
        { side: "bids", level: { price: 100, count: 1, amount: 1 } },
      ]),
    );

    state = reducer(
      state,
      applyLevels([
        { side: "bids", level: { price: 100, count: 2, amount: 3 } },
      ]),
    );

    expect(Object.keys(state.bids)).toHaveLength(1);
    expect(state.bids[100]).toEqual({ price: 100, count: 2, amount: 3 });
  });

  test("deletes a level when count === 0", () => {
    let state = reducer(undefined, { type: "init" });

    state = reducer(
      state,
      applyLevels([
        { side: "asks", level: { price: 101, count: 1, amount: 1 } },
      ]),
    );

    state = reducer(
      state,
      applyLevels([
        { side: "asks", level: { price: 101, count: 0, amount: 0 } },
      ]),
    );

    expect(state.asks).toEqual({});
  });
});

describe("orderbook slice replaceBook", () => {
  test("replaces both sides from snapshot", () => {
    let state = reducer(undefined, { type: "init" });

    state = reducer(
      state,
      applyLevels([
        { side: "bids", level: { price: 50, count: 1, amount: 1 } },
      ]),
    );

    state = reducer(
      state,
      replaceBook({
        bids: [{ price: 100, count: 1, amount: 2 }],
        asks: [{ price: 101, count: 1, amount: 1 }],
      }),
    );

    expect(state.bids[100]).toEqual({ price: 100, count: 1, amount: 2 });
    expect(state.asks[101]).toEqual({ price: 101, count: 1, amount: 1 });
    expect(state.bids[50]).toBeUndefined();
    expect(state.isLoading).toBe(false);
  });
});
