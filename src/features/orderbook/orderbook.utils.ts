import { OrderBookLevel, OrderBookSide } from "./orderbook.types";

export function parseLevelTuple(
  tuple: [number, number, number],
): { side: OrderBookSide; level: OrderBookLevel } {
  const [price, count, amount] = tuple;
  return {
    side: amount > 0 ? "bids" : "asks",
    level: { price, count, amount: Math.abs(amount) },
  };
}

export function applyLevel(
  book: Record<number, OrderBookLevel>,
  level: OrderBookLevel,
): void {
  if (level.count === 0) {
    delete book[level.price];
  } else {
    book[level.price] = level;
  }
}
