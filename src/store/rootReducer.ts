import { combineReducers } from "@reduxjs/toolkit";
import orderbookReducer from "../features/orderbook/orderbook.slice";

const rootReducer = combineReducers({
  orderbook: orderbookReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
export default rootReducer;
