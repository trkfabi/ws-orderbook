import { eventChannel, END, EventChannel, Task } from "redux-saga";
import {
  take,
  put,
  call,
  fork,
  cancel,
  cancelled,
  delay,
  race,
} from "redux-saga/effects";
import {
  setConnected,
  replaceBook,
  applyLevels,
  setPrecision,
  reconnectRequested,
  wsDisconnected,
} from "./orderbook.slice";
import { parseLevelTuple } from "./orderbook.utils";
import {
  OrderBookLevel,
  OrderBookSide,
  Precision,
  WsChannelEvent,
} from "./orderbook.types";

const WS_URL = "wss://api-pub.bitfinex.com/ws/2";
const SYMBOL = "tBTCUSD";
const RECONNECT_DELAY_MS = 3000;
const FLUSH_MS = 100;

function createOrderBookChannel(
  precision: Precision,
): EventChannel<WsChannelEvent> {
  return eventChannel((emit) => {
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      emit({ type: "CONNECTED" });
      ws.send(
        JSON.stringify({
          event: "subscribe",
          channel: "book",
          symbol: SYMBOL,
          prec: precision,
          freq: "F0",
          len: "25",
        }),
      );
    };

    ws.onmessage = (e) => {
      try {
        const payload = JSON.parse(e.data);
        emit({ type: "MESSAGE", payload });
      } catch {
        // Ignore malformed frames
      }
    };

    ws.onerror = () => emit({ type: "ERROR" });

    ws.onclose = () => emit(END);

    return () => {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    };
  });
}

function parseRawLevels(rawList: number[][]): {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
} {
  const bids: OrderBookLevel[] = [];
  const asks: OrderBookLevel[] = [];

  rawList.forEach((tuple) => {
    const { side, level } = parseLevelTuple(tuple as [number, number, number]);
    if (side === "bids") bids.push(level);
    else asks.push(level);
  });

  return { bids, asks };
}

function* handleOrderBookSession(precision: Precision): Generator {
  const channel = (yield call(
    createOrderBookChannel,
    precision,
  )) as EventChannel<WsChannelEvent>;
  let chanId: number | null = null;
  const pending: Array<{ side: OrderBookSide; level: OrderBookLevel }> = [];

  try {
    while (true) {
      const { event, tick } = (yield race({
        event: take(channel),
        tick: delay(FLUSH_MS),
      })) as { event?: WsChannelEvent; tick?: true };

      if (tick) {
        if (pending.length) {
          yield put(applyLevels(pending.splice(0)));
        }
        continue;
      }

      if (!event) continue;

      if (event.type === "CONNECTED") {
        yield put(setConnected(true));
      }

      if (event.type === "ERROR") {
        channel.close();
        break;
      }

      if (event.type === "MESSAGE") {
        const data = event.payload;

        if (typeof data === "object" && !Array.isArray(data)) {
          if (data.event === "subscribed") {
            chanId = data.chanId;
          }
          continue;
        }

        if (!Array.isArray(data) || data[0] !== chanId) continue;
        if (data[1] === "hb") continue;

        const payload = data[1];

        if (Array.isArray(payload) && Array.isArray(payload[0])) {
          pending.length = 0;
          const { bids, asks } = parseRawLevels(payload as number[][]);
          yield put(replaceBook({ bids, asks }));
        } else if (Array.isArray(payload)) {
          const { side, level } = parseLevelTuple(
            payload as [number, number, number],
          );
          pending.push({ side, level });
        }
      }
    }
  } finally {
    if (pending.length) {
      yield put(applyLevels(pending.splice(0)));
    }
    const wasCancelled: boolean = yield cancelled();
    if (wasCancelled) {
      channel.close();
      return;
    }

    yield put(wsDisconnected());
  }
}

export function* orderBookRootSaga(): Generator {
  let currentPrecision: Precision = "P0";
  let sessionTask: Task = yield fork(handleOrderBookSession, currentPrecision);

  while (true) {
    const action: { type: string; payload?: Precision } = yield take([
      setPrecision.type,
      reconnectRequested.type,
      wsDisconnected.type,
    ]);

    if (action.type === setPrecision.type && action.payload) {
      currentPrecision = action.payload;
    }

    if (action.type === wsDisconnected.type) {
      yield delay(RECONNECT_DELAY_MS);
    }

    yield cancel(sessionTask);
    sessionTask = yield fork(handleOrderBookSession, currentPrecision);
  }
}
