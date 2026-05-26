import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  OrderBookLevel,
  OrderBookState,
  Precision,
  ViewMode,
} from "./orderbook.types";
import { applyLevel } from "./orderbook.utils";

const initialState: OrderBookState = {
  bids: {},
  asks: {},
  viewMode: "dual",
  precision: "P0",
  connected: false,
  isLoading: true,
};

const orderbookSlice = createSlice({
  name: "orderbook",
  initialState,
  reducers: {
    setConnected(state, action: PayloadAction<boolean>) {
      state.connected = action.payload;
    },

    replaceBook(
      state,
      action: PayloadAction<{ bids: OrderBookLevel[]; asks: OrderBookLevel[] }>,
    ) {
      state.bids = {};
      state.asks = {};
      for (const level of action.payload.bids) {
        applyLevel(state.bids, level);
      }
      for (const level of action.payload.asks) {
        applyLevel(state.asks, level);
      }
      state.isLoading = false;
    },

    applyLevels(
      state,
      action: PayloadAction<
        Array<{ side: "bids" | "asks"; level: OrderBookLevel }>
      >,
    ) {
      for (const { side, level } of action.payload) {
        applyLevel(state[side], level);
      }
    },

    setViewMode(state, action: PayloadAction<ViewMode>) {
      state.viewMode = action.payload;
    },

    setPrecision(state, action: PayloadAction<Precision>) {
      state.precision = action.payload;
      state.bids = {};
      state.asks = {};
      state.isLoading = true;
    },

    reconnectRequested() {},

    wsDisconnected(state) {
      state.connected = false;
      state.bids = {};
      state.asks = {};
      state.isLoading = true;
    },
  },
});

export const {
  setConnected,
  replaceBook,
  applyLevels,
  setViewMode,
  setPrecision,
  reconnectRequested,
  wsDisconnected,
} = orderbookSlice.actions;

export default orderbookSlice.reducer;
