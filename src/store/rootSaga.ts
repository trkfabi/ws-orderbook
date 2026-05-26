import { all } from "redux-saga/effects";
import { orderBookRootSaga } from "../features/orderbook/orderbook.saga";

export function* rootSaga() {
  yield all([orderBookRootSaga()]);
}
