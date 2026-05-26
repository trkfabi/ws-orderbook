import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { OrderBookEntry } from "../../features/orderbook/orderbook.types";

type Props = {
  entry: OrderBookEntry;
  maxTotal: number;
  side: "bids" | "asks";
};

const OrderBookRow = memo(({ entry, maxTotal, side }: Props) => {
  const isBid = side === "bids";
  const depthScale =
    maxTotal > 0 ? Math.min(1, Math.max(0, entry.total / maxTotal)) : 0;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.depthBar,
          isBid ? styles.depthBarBid : styles.depthBarAsk,
          {
            transform: [{ scaleX: depthScale }],
            transformOrigin: isBid ? "right center" : "left center",
          },
        ]}
      />

      <Text style={[styles.price, { color: isBid ? "#00b87a" : "#e05050" }]}>
        {entry.price.toLocaleString("en-US", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })}
      </Text>

      <Text style={styles.amount}>{entry.amount.toFixed(4)}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 28,
    paddingHorizontal: 12,
    overflow: "hidden",
    position: "relative",
  },
  depthBar: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: "100%",
    opacity: 0.6,
  },
  depthBarBid: {
    right: 0,
    backgroundColor: "#1b3a2e",
  },
  depthBarAsk: {
    left: 0,
    backgroundColor: "#3a1b1b",
  },
  price: {
    fontSize: 13,
    fontWeight: "500",
    zIndex: 1,
    flex: 1,
  },
  amount: {
    fontSize: 13,
    color: "#d1d4dc",
    zIndex: 1,
    textAlign: "right",
    flex: 1,
  },
});

export default OrderBookRow;
