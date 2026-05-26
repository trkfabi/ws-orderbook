import React, { useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  ListRenderItemInfo,
} from "react-native";
import { shallowEqual, useSelector } from "react-redux";
import {
  selectVisibleBids,
  selectVisibleAsks,
  selectViewMode,
  selectMaxTotal,
  selectSpread,
  selectConnected,
  selectMidPrice,
  selectIsLoading,
} from "../../features/orderbook/orderbook.selectors";
import { OrderBookEntry } from "../../features/orderbook/orderbook.types";
import { useNetworkReconnect } from "../../hooks/useNetworkReconnect";
import OrderBookRow from "./OrderBookRow";
import OrderBookControls from "./OrderBookControls";
import { SafeAreaView } from "react-native-safe-area-context";

const ROW_HEIGHT = 28;

function ColumnHeader() {
  return (
    <View style={styles.headerContainer}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Price</Text>
        <Text style={[styles.headerTitle, styles.headerRight]}>Amount</Text>
      </View>
      <View style={styles.headerRow}>
        <Text style={styles.headerSubtitle}>BTC</Text>
        <Text style={[styles.headerSubtitle, styles.headerRight]}>USD</Text>
      </View>
    </View>
  );
}

type MidPriceRowProps = {
  midPrice: number | null;
  spread: number | null;
};

function MidPriceRow({ midPrice, spread }: MidPriceRowProps) {
  if (midPrice == null) return null;

  return (
    <View style={styles.midPriceRow}>
      <Text style={styles.midPriceText}>
        {midPrice.toLocaleString("en-US", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })}
      </Text>
      {spread != null && (
        <Text style={styles.spreadInline}>
          Spread {spread.toLocaleString("en-US", { maximumFractionDigits: 1 })}
        </Text>
      )}
    </View>
  );
}

const keyExtractorBid = (item: OrderBookEntry) => `bid-${item.price}`;
const keyExtractorAsk = (item: OrderBookEntry) => `ask-${item.price}`;

const getItemLayout = (_: unknown, index: number) => ({
  length: ROW_HEIGHT,
  offset: ROW_HEIGHT * index,
  index,
});

export default function OrderBook() {
  useNetworkReconnect();

  const bids = useSelector(selectVisibleBids, shallowEqual);
  const asks = useSelector(selectVisibleAsks, shallowEqual);
  const viewMode = useSelector(selectViewMode);
  const maxTotal = useSelector(selectMaxTotal);
  const spread = useSelector(selectSpread);
  const connected = useSelector(selectConnected);
  const midPrice = useSelector(selectMidPrice);
  const isLoading = useSelector(selectIsLoading);

  const renderBidRow = useCallback(
    ({ item }: ListRenderItemInfo<OrderBookEntry>) => (
      <OrderBookRow entry={item} maxTotal={maxTotal} side="bids" />
    ),
    [maxTotal],
  );

  const renderAskRow = useCallback(
    ({ item }: ListRenderItemInfo<OrderBookEntry>) => (
      <OrderBookRow entry={item} maxTotal={maxTotal} side="asks" />
    ),
    [maxTotal],
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#00b87a" size="large" />
          <Text style={styles.loadingText}>
            {connected ? "Loading..." : "Connecting..."}
          </Text>
        </View>
        <OrderBookControls />
      </SafeAreaView>
    );
  }

  const midPriceRow = <MidPriceRow midPrice={midPrice} spread={spread} />;

  const listProps = {
    showsVerticalScrollIndicator: false as const,
    scrollEnabled: true,
    initialNumToRender: 25,
    windowSize: 5,
    removeClippedSubviews: true,
    getItemLayout,
  };

  return (
    <SafeAreaView style={styles.container}>
      <ColumnHeader />

      {viewMode === "dual" && (
        <>
          <View style={styles.listPane}>
            <FlatList
              data={asks}
              keyExtractor={keyExtractorAsk}
              renderItem={renderAskRow}
              {...listProps}
            />
          </View>
          {midPriceRow}
          <View style={styles.listPane}>
            <FlatList
              data={bids}
              keyExtractor={keyExtractorBid}
              renderItem={renderBidRow}
              {...listProps}
            />
          </View>
        </>
      )}

      {viewMode === "asks" && (
        <>
          <FlatList
            data={asks}
            keyExtractor={keyExtractorAsk}
            renderItem={renderAskRow}
            {...listProps}
          />
          {midPriceRow}
        </>
      )}

      {viewMode === "bids" && (
        <>
          {midPriceRow}
          <FlatList
            data={bids}
            keyExtractor={keyExtractorBid}
            renderItem={renderBidRow}
            {...listProps}
          />
        </>
      )}

      <OrderBookControls />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1d26",
  },
  listPane: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    color: "#8a8d9a",
    fontSize: 14,
  },
  midPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#2a2d3a",
  },
  midPriceText: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700",
  },
  spreadInline: {
    color: "#8a8d9a",
    fontSize: 12,
  },
  headerContainer: {
    paddingHorizontal: 12,
    paddingTop: 0,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2d3a",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  headerSubtitle: {
    color: "#8a8d9a",
    fontSize: 15,
    marginTop: 4,
  },
  headerRight: {
    textAlign: "right",
  },
});
