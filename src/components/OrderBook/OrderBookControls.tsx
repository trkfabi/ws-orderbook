import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "../../store";
import {
  setViewMode,
  setPrecision,
} from "../../features/orderbook/orderbook.slice";
import {
  selectViewMode,
  selectPrecision,
  selectBidAskRatio,
} from "../../features/orderbook/orderbook.selectors";
import {
  ViewMode,
  PRECISION_OPTIONS,
  PrecisionOption,
} from "../../features/orderbook/orderbook.types";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LayoutAnimation, Platform, UIManager } from "react-native";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const ViewModeIcon = ({ mode }: { mode: ViewMode }) => {
  return (
    <View style={iconStyles.wrapper}>
      <View style={iconStyles.leftCol}>
        <View style={iconStyles.leftBar} />
        <View style={iconStyles.leftBar} />
        <View style={iconStyles.leftBar} />
      </View>

      <View style={iconStyles.rightCol}>
        {mode === "asks" ? (
          <View style={[iconStyles.askFill, iconStyles.fillFull]} />
        ) : mode === "bids" ? (
          <View style={[iconStyles.bidFill, iconStyles.fillFull]} />
        ) : (
          <>
            <View style={[iconStyles.askFill, { flex: 1 }]} />
            <View style={[iconStyles.bidFill, { flex: 1 }]} />
          </>
        )}
      </View>
    </View>
  );
};

export default function OrderBookControls() {
  const dispatch = useDispatch<AppDispatch>();
  const viewMode = useSelector(selectViewMode);
  const precision = useSelector(selectPrecision);
  const ratio = useSelector(selectBidAskRatio);

  const [openModal, setOpenModal] = useState<"precision" | null>(null);

  const currentPrecision =
    PRECISION_OPTIONS.find((o) => o.value === precision) ??
    PRECISION_OPTIONS[0];

  const handleViewModeToggle = () => {
    const next: Record<ViewMode, ViewMode> = {
      dual: "bids",
      bids: "asks",
      asks: "dual",
    };
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    dispatch(setViewMode(next[viewMode]));
  };

  return (
    <View style={styles.wrapper}>
      {/* B/S ratio bar */}
      <View style={styles.ratioRow}>
        <View style={[styles.ratioBadge, styles.ratioBadgeBid]}>
          <Text style={[styles.ratioBadgeText, styles.ratioBadgeTextBid]}>
            B
          </Text>
        </View>

        <View style={styles.ratioBarsRow}>
          <View
            style={[styles.ratioBar, styles.ratioBidFill, { flex: ratio.bid }]}
          >
            <Text style={styles.ratioPercent}>{ratio.bid}%</Text>
          </View>
          <View
            style={[styles.ratioBar, styles.ratioAskFill, { flex: ratio.ask }]}
          >
            <Text style={styles.ratioPercent}>{ratio.ask}%</Text>
          </View>
        </View>

        <View style={[styles.ratioBadge, styles.ratioBadgeAsk]}>
          <Text style={[styles.ratioBadgeText, styles.ratioBadgeTextAsk]}>
            S
          </Text>
        </View>
      </View>

      {/* Bottom row: precision | view mode toggle */}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => setOpenModal("precision")}
        >
          <Text style={styles.controlButtonText}>{currentPrecision.label}</Text>
          <MaterialCommunityIcons name="chevron-down" size={20} color="#fff" />
        </TouchableOpacity>

        <View style={styles.rightControls}>
          {/* View mode toggle */}
          <TouchableOpacity
            style={styles.viewModeButton}
            onPress={handleViewModeToggle}
          >
            <ViewModeIcon mode={viewMode} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Shared modal for both dropdowns */}
      <Modal
        visible={openModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenModal(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setOpenModal(null)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Aggregation level</Text>
              <TouchableOpacity
                onPress={() => setOpenModal(null)}
                style={styles.modalCloseButton}
                hitSlop={10}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={22}
                  color="#ffffff"
                />
              </TouchableOpacity>
            </View>

            {openModal === "precision" && (
              <FlatList
                data={PRECISION_OPTIONS}
                keyExtractor={(item) => item.value}
                renderItem={({ item }: { item: PrecisionOption }) => (
                  <TouchableOpacity
                    style={[
                      styles.modalItem,
                      item.value === precision && styles.modalItemActive,
                    ]}
                    onPress={() => {
                      dispatch(setPrecision(item.value)); // sends P0-P3 to WS
                      setOpenModal(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalItemText,
                        item.value === precision && styles.modalItemTextActive,
                      ]}
                    >
                      {item.label} {/* shows 0.1 / 1 / 10 / 100 */}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const iconStyles = StyleSheet.create({
  wrapper: {
    width: 28,
    height: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  leftCol: {
    width: 12,
    height: "100%",
    justifyContent: "space-between",
    paddingVertical: 1,
  },
  leftBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  rightCol: {
    flex: 1,
    height: "100%",
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  askFill: {
    backgroundColor: "#e05050",
    opacity: 1,
  },
  bidFill: {
    backgroundColor: "#00b87a",
    opacity: 1,
  },
  fillFull: {
    flex: 1,
  },
  bar: {
    // legacy (kept to avoid style ref issues if any)
    height: 7,
    borderRadius: 2,
  },
});

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    borderTopColor: "#2a2d3a",
  },
  ratioRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 0,
    position: "relative",
  },
  ratioBadge: {
    width: 22,
    height: 22,
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    backgroundColor: "transparent",
    zIndex: 1,
  },
  ratioBadgeBid: {
    borderColor: "#00b87a",
  },
  ratioBadgeAsk: {
    borderColor: "#e05050",
  },
  ratioBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  ratioBadgeTextBid: {
    color: "#00b87a",
  },
  ratioBadgeTextAsk: {
    color: "#e05050",
  },
  ratioBarsRow: {
    flex: 1,
    flexDirection: "row",
    height: 20,
    gap: 2,
    // Extend beneath the B/S badges so the bars "start under" them
    marginLeft: -22,
    marginRight: -22,
    zIndex: 0,
  },
  ratioBar: {
    borderRadius: 4,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#2a2d3a",
    opacity: 0.6,
  },
  ratioBidFill: {
    backgroundColor: "#1b6e57",
  },
  ratioAskFill: {
    backgroundColor: "#7a2020",
  },
  ratioPercent: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  rightControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  controlButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#2a2d3a",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8, // espacio antes del viewModeButton
  },
  controlButtonText: {
    color: "#fff",
    fontSize: 20,
  },
  chevron: {
    color: "#fff",
    fontSize: 20,
    textAlign: "right",
    paddingRight: 10,
  },
  viewModeButton: {
    backgroundColor: "#2a2d3a",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1e2130",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 40,
  },
  modalHandle: {
    alignSelf: "center",
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.25)",
    marginTop: -6,
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  modalCloseButton: {
    padding: 4,
  },
  modalItem: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  modalItemActive: {
    backgroundColor: "#2a2d3a",
  },
  modalItemText: {
    color: "#8a8d9a",
    fontSize: 15,
  },
  modalItemTextActive: {
    color: "#ffffff",
    fontWeight: "600",
  },
});
