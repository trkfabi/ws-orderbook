import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import * as Network from "expo-network";
import { AppDispatch } from "../store";
import { selectConnected } from "../features/orderbook/orderbook.selectors";
import { reconnectRequested } from "../features/orderbook/orderbook.slice";

export function useNetworkReconnect() {
  const dispatch = useDispatch<AppDispatch>();
  const connected = useSelector(selectConnected);
  const wasOnlineRef = useRef<boolean>(true);

  useEffect(() => {
    const intervalId = setInterval(async () => {
      const state = await Network.getNetworkStateAsync();
      const isOnline = !!state.isConnected && !!state.isInternetReachable;

      if (!wasOnlineRef.current && isOnline && !connected) {
        dispatch(reconnectRequested());
      }

      wasOnlineRef.current = isOnline;
    }, 3000);

    return () => clearInterval(intervalId);
  }, [connected, dispatch]);
}
