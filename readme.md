# Real-time WebSocket UI (React Native / Expo)

A POC showing how to drive a React Native screen from a live WebSocket feed: connect, subscribe, apply snapshots and incremental updates, batch dispatches, reconnect on failure, and render via Redux selectors without putting transport logic in components.

The demo uses a **public market-data WebSocket** (Bitfinex WS v2) as a realistic high-frequency stream. The project is about the **pattern**, not a specific exchange integration.

## What this demonstrates

- WebSocket subscription lifecycle: connect, subscribe, full snapshot, then incremental updates
- Batched Redux dispatches (~100ms) to avoid render storms under burst traffic
- Auto-reconnect when the socket drops; network restore triggers a new session via `reconnectRequested`
- Single source of truth in Redux; UI reads memoized selectors only
- Domain UI on top of the same pipeline: view modes (dual / bids / asks), precision selector, depth bars, bid/ask ratio

## Architecture

```mermaid
flowchart TB
  WS[WebSocket feed] --> Saga[redux-saga session]
  Saga -->|replaceBook snapshot| Reducer[RTK slice]
  Saga -->|applyLevels batched| Reducer
  Reducer --> Store["Record price to Level"]
  Store --> Selectors[reselect projectors]
  Selectors --> UI[FlatList + memo rows]
  NetHook[expo-network hook] -->|reconnectRequested| Saga
```

| Layer     | Location                                   | Responsibility                                                                                   |
| --------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Saga      | `src/features/orderbook/orderbook.saga.ts` | Transport only: socket, subscribe, parse frames, batch flush, cancel/restart on precision change |
| Reducer   | `orderbook.slice.ts`, `orderbook.utils.ts` | Pure mutations: `replaceBook` (snapshot), `applyLevels` (batched deltas) via shared `applyLevel` |
| Selectors | `orderbook.selectors.ts`                   | Sort, slice top 25 rows, cumulative totals, ask display order for dual view                      |
| UI        | `src/components/OrderBook/`                | `useSelector` + `shallowEqual`; no WebSocket or book logic                                       |

**Data flow**

1. Saga opens WS, subscribes, and maps frames to `{ side, level }` payloads (no sort, no totals in saga).
2. Snapshot → `replaceBook({ bids, asks })` clears and fills `Record<number, OrderBookLevel>`.
3. Incremental updates accumulate in a buffer; every 100ms → `applyLevels([...])`.
4. Selectors project `Object.values(book)` → sorted visible rows with view-only `total`.
5. `OrderBook` renders lists; `useNetworkReconnect` dispatches reconnect when connectivity returns.

## State management

| Piece             | Role in this POC                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------ |
| **Redux Toolkit** | Slice for predictable, testable updates on keyed levels (`Record<number, OrderBookLevel>`)                   |
| **Redux-Saga**    | Side effects: `eventChannel` for WS, `race` with flush timer, fork/cancel session on precision or disconnect |
| **Reselect**      | Memoized projectors so sort/slice/totals run only when the orderbook slice changes                           |
| **react-redux**   | Components stay presentational; one subscription model for the tree                                          |

`store/index.ts` sets `serializableCheck: false` because saga channels and WS handles are not serializable. That is intentional for this POC; do not copy blindly into apps that persist or hydrate state.

## Assumptions

- Streaming source is a **public** WebSocket API (no auth, no signing).
- Fixed demo params in saga: symbol `tBTCUSD`, book channel, `len=25`, `freq=F0`.
- Full book lives in memory on the client; UI shows at most 25 levels per side after projection.
- Network reachability is polled every 3s with `expo-network` (not event-driven NetInfo).
- Single feature slice; no persistence, offline queue, or multi-symbol support.

## Tradeoffs

| Choice                                | Benefit                                                                 | Cost                                          |
| ------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------- |
| Redux + Saga vs Zustand / a WS hook   | Clear split: transport vs state vs view; easy to test reducer/selectors | More boilerplate for one screen               |
| `Record` keyed store vs sorted arrays | O(1) insert/update/delete by price                                      | Sort still runs in selectors on read          |
| Batched `applyLevels` (100ms)         | Fewer renders under load                                                | Up to ~100ms latency on incremental UI        |
| Saga `eventChannel`                   | Clean subscribe/unsubscribe and cancellation                            | Harder to step-debug than `useEffect` + WS    |
| Poll network every 3s                 | Works in Expo without extra native modules                              | Coarser reconnect than listener-based NetInfo |
| Depth bar via `width` %               | Simple styling                                                          | Not as GPU-friendly as `transform: scaleX`    |

**Out of scope for this POC:** structured logging, error boundaries, exponential backoff, i18n, accessibility pass, production hardening.

## Project layout

```
src/
  features/orderbook/   # slice, saga, selectors, types, utils, tests
  store/                # configureStore, rootReducer, rootSaga
  components/OrderBook/ # OrderBook, OrderBookRow, OrderBookControls
  hooks/                # useNetworkReconnect
```

## Run locally

```bash
npm install
npm start
npm run typecheck
npm test
```

Use the Expo CLI prompts to open iOS, Android, or web. The screen should show a live book once the socket connects and the first snapshot arrives.

## Testing

Unit tests cover reducer invariants (`applyLevels`, `replaceBook`, delete on `count === 0`) and selector behavior (bid sort descending, ask display order with best ask nearest the mid row in dual view).
