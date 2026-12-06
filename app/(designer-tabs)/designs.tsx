import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../../utils/api";
import { useAuthStore } from "../../store/authStore";
import StickyHeader from "../../components/StickyHeader";

// 🔧 NEW: Helper function to format price as requested
const formatK = (val: number | null | undefined): string => {
  if (val == null || val === 0) return "0";
  if (val < 1000) return val.toString(); // Handles 100, 999, etc.
  const k = val / 1000;
  return k % 1 === 0 ? `${k}K` : `${k.toFixed(1)}K`; // Handles 6000 -> 6K, 6500 -> 6.5K
};

// 🔧 NEW: Standalone Card Component to manage its own carousel timer
const DesignCard = ({ design, onToggle, onDelete, onNavigate }: any) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Support both old single cover_image and new multiple cover_images
  const images =
    Array.isArray(design.cover_images) && design.cover_images.length > 0
      ? design.cover_images
      : design.cover_image
        ? [design.cover_image]
        : [];

  useEffect(() => {
    if (images.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % images.length);
      }, 5000); // Change image every 5 seconds
      return () => clearInterval(interval);
    }
  }, [images.length]);

  return (
    <View style={styles.designCard}>
      <TouchableOpacity
        style={styles.cardTouchable}
        onPress={() => onNavigate(design.id)}
        activeOpacity={0.8}
      >
        <View style={styles.cardImageContainer}>
          {images.length > 0 ? (
            <Image
              source={{ uri: images[currentIndex] }}
              style={styles.cardImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.cardImagePlaceholder}>
              <Ionicons name="home-outline" size={32} color="#D1D5DB" />
            </View>
          )}

          {/* 🔧 NEW: Pagination dots for multiple images */}
          {images.length > 1 && (
            <View style={styles.paginationContainer}>
              {images.map((_: any, idx: number) => (
                <View
                  key={idx}
                  style={[
                    styles.paginationDot,
                    idx === currentIndex && styles.paginationDotActive,
                  ]}
                />
              ))}
            </View>
          )}

          <View
            style={[
              styles.statusBadge,
              design.is_sold
                ? styles.soldBadge
                : design.is_active
                  ? styles.activeBadge
                  : styles.inactiveBadge,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                design.is_sold
                  ? styles.soldText
                  : design.is_active
                    ? styles.activeText
                    : styles.inactiveText,
              ]}
            >
              {design.is_sold
                ? "Sold"
                : design.is_active
                  ? "Active"
                  : "Inactive"}
            </Text>
          </View>
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {design.project_title}
          </Text>

          {design.is_sold ? (
            <View style={styles.soldInfo}>
              <Ionicons name="person" size={12} color="#6B7280" />
              <Text style={styles.soldInfoText}>
                Sold to {design.sold_to_name}
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.cardMeta}>
                <Ionicons name="home-outline" size={12} color="#6B7280" />
                <Text style={styles.cardMetaText}>
                  {design.house_type_display}
                </Text>
              </View>
              <View style={styles.cardMeta}>
                <Ionicons name="resize-outline" size={12} color="#6B7280" />
                <Text style={styles.cardMetaText}>
                  {design.floor_area}m² • {design.num_rooms}R
                </Text>
              </View>
              <View style={styles.cardMeta}>
                <Ionicons name="cash-outline" size={12} color="#22B8B2" />
                <Text style={styles.priceMetaText}>
                  ₱{formatK(design.price_min)} - ₱{formatK(design.price_max)}
                </Text>
              </View>
            </>
          )}
        </View>
      </TouchableOpacity>

      {!design.is_sold && (
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onToggle(design)}
          >
            <Ionicons
              name={design.is_active ? "eye-off-outline" : "eye-outline"}
              size={14}
              color="#1F3A5F"
            />
            <Text style={styles.actionButtonText}>
              {design.is_active ? "Hide" : "Show"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => onDelete(design)}
          >
            <Ionicons name="trash-outline" size={14} color="#EF4444" />
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export default function DesignerDesignsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [designs, setDesigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [purchaseRequestCount, setPurchaseRequestCount] = useState(0);

  const fetchDesigns = async () => {
    try {
      const response = await api.get("projects/designer/designs/");
      setDesigns(response.data);
    } catch (error) {
      console.error("Error fetching designs:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchPurchaseRequestCount = async () => {
    try {
      const response = await api.get("projects/designer/purchase-requests/");
      setPurchaseRequestCount(response.data.length);
    } catch (error) {
      console.error("Error fetching purchase request count:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDesigns();
      fetchPurchaseRequestCount();
      const interval = setInterval(fetchPurchaseRequestCount, 30000);
      return () => clearInterval(interval);
    }, []),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDesigns();
    fetchPurchaseRequestCount();
  }, []);

  const handleToggleActive = async (design: any) => {
    const newStatus = design.is_active ? "inactive" : "active";
    try {
      await api.patch(`projects/designer/designs/${design.id}/`, {
        is_active: !design.is_active,
      });
      Alert.alert("Success", `Design marked as ${newStatus}.`);
      fetchDesigns();
    } catch (error) {
      Alert.alert("Error", "Failed to update design status.");
    }
  };

  const handleDelete = (design: any) => {
    Alert.alert(
      "Delete Design",
      `Are you sure you want to delete "${design.project_title}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`projects/designer/designs/${design.id}/`);
              Alert.alert("Success", "Design deleted.");
              fetchDesigns();
            } catch (error) {
              Alert.alert("Error", "Failed to delete design.");
            }
          },
        },
      ],
    );
  };

  if (loading && designs.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <StickyHeader
          firstName={user?.first_name || "Designer"}
          role="Designer"
          profilePicture={user?.profile_picture}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StickyHeader
        firstName={user?.first_name || "Designer"}
        role="Designer"
        profilePicture={user?.profile_picture}
      />

      <View style={styles.headerSection}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>My Designs</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/(designer-tabs)/upload-design")}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>New</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.headerSubtitle}>
          {designs.length} {designs.length === 1 ? "design" : "designs"}{" "}
          published
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {designs.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="grid-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No designs yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap `New` to publish your first pre-made design
            </Text>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {designs.map((design) => (
              <DesignCard
                key={design.id}
                design={design}
                onToggle={handleToggleActive}
                onDelete={handleDelete}
                onNavigate={(id: string) =>
                  router.push({
                    pathname: "/(designer-tabs)/design-detail/[id]",
                    params: { id: id.toString(), edit: "true" },
                  })
                }
              />
            ))}
          </View>
        )}
        <View style={{ height: 120 }} />
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/(designer-tabs)/purchase-requests")}
        activeOpacity={0.85}
      >
        <Ionicons name="cart-outline" size={26} color="#FFFFFF" />
        {purchaseRequestCount > 0 && (
          <View style={styles.fabBadge}>
            <Text style={styles.fabBadgeText}>
              {purchaseRequestCount > 99 ? "99+" : purchaseRequestCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  headerSection: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 4,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#22B8B2",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  addBtnText: { fontSize: 13, fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    textAlign: "center",
    paddingHorizontal: 40,
  },

  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  designCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTouchable: {},
  cardImageContainer: {
    height: 120,
    position: "relative",
    backgroundColor: "#F3F4F6",
  },
  cardImage: { width: "100%", height: "100%" },
  cardImagePlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  // 🔧 NEW: Pagination dot styles for the carousel
  paginationContainer: {
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  paginationDotActive: {
    backgroundColor: "#FFFFFF",
    width: 12,
  },

  statusBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeBadge: { backgroundColor: "#D1FAE5" },
  inactiveBadge: { backgroundColor: "#F3F4F6" },
  soldBadge: { backgroundColor: "#FEE2E2" },
  statusBadgeText: {
    fontSize: 9,
    fontFamily: "Inter-SemiBold",
    textTransform: "uppercase",
  },
  activeText: { color: "#059669" },
  inactiveText: { color: "#6B7280" },
  soldText: { color: "#DC2626" },

  cardContent: { padding: 10 },
  cardTitle: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 6,
    minHeight: 32,
  },
  cardMeta: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  cardMetaText: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginLeft: 4,
  },
  priceMetaText: {
    fontSize: 11,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginLeft: 4,
  },

  soldInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  soldInfoText: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    flex: 1,
  },

  cardActions: {
    flexDirection: "row",
    paddingHorizontal: 8,
    paddingBottom: 10,
    gap: 6,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#F8F9FB",
    borderWidth: 1,
    borderColor: "#1F3A5F",
    gap: 4,
  },
  actionButtonText: {
    fontSize: 10,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
  },
  deleteButton: { borderColor: "#EF4444" },
  deleteButtonText: {
    fontSize: 10,
    fontFamily: "Inter-SemiBold",
    color: "#EF4444",
  },

  fab: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#1F3A5F",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#1F3A5F",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
  },
  fabBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#EF4444",
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  fabBadgeText: {
    fontSize: 11,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
