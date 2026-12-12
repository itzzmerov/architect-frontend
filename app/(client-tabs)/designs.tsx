import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import StickyHeader from "../../components/StickyHeader";
import { useAuthStore } from "../../store/authStore";
import api from "../../utils/api";
import { formatBudget } from "../../utils/formatters";

// Helper function to format price (e.g., 6K, 6.5K, 999)
const formatK = (val: number | null | undefined): string => {
  if (val == null || val === 0) return "0";
  if (val < 1000) return val.toString();
  const k = val / 1000;
  return k % 1 === 0 ? `${k}K` : `${k.toFixed(1)}K`;
};

// 🔧 NEW: Standalone Card Component to manage its own 5-second carousel timer
const DesignCard = ({ design, onChat, onNavigate }: any) => {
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
          {!design.is_sold && (design.price_min || design.price_max) && (
            <View style={styles.priceBadge}>
              <Text style={styles.priceBadgeText}>
                ₱{formatK(design.price_min)} - ₱{formatK(design.price_max)}
              </Text>
            </View>
          )}

          {images.length > 0 ? (
            <Image
              source={{ uri: images[currentIndex] }}
              style={styles.cardImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.cardImagePlaceholder}>
              <Ionicons name="home-outline" size={40} color="#D1D5DB" />
            </View>
          )}

          <View style={styles.designerBadge}>
            <Ionicons name="person" size={12} color="#FFFFFF" />
            <Text style={styles.designerBadgeText}>{design.designer_name}</Text>
          </View>

          {design.is_sold && (
            <View style={styles.soldOverlay}>
              <Text style={styles.soldOverlayText}>SOLD</Text>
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
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {design.project_title}
          </Text>
          <View style={styles.cardMeta}>
            <Ionicons name="home-outline" size={14} color="#6B7280" />
            <Text style={styles.cardMetaText}>{design.house_type_display}</Text>
          </View>
          <View style={styles.cardMeta}>
            <Ionicons name="resize-outline" size={14} color="#6B7280" />
            <Text style={styles.cardMetaText}>
              {design.floor_area} sqm • {design.num_rooms} Rooms
            </Text>
          </View>
          {design.budget_min && design.budget_max && (
            <View style={styles.cardMeta}>
              <Ionicons name="cash-outline" size={14} color="#6B7280" />
              <Text style={styles.cardMetaText}>
                Est. Build: ₱{formatBudget(design.budget_min)} - ₱
                {formatBudget(design.budget_max)}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>

      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => onChat(design.designer, design.designer_name, design)}
        >
          <Ionicons name="chatbubble-outline" size={16} color="#1F3A5F" />
          <Text style={styles.actionButtonText}>Chat</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.buyButton,
            design.is_sold && styles.soldButtonCard,
          ]}
          onPress={() => {
            if (!design.is_sold) {
              onNavigate(design.id);
            }
          }}
          disabled={design.is_sold}
        >
          <Ionicons
            name={design.is_sold ? "lock-closed-outline" : "cart-outline"}
            size={16}
            color="#FFFFFF"
          />
          <Text style={[styles.actionButtonText, styles.actionButtonTextWhite]}>
            {design.is_sold ? "Sold" : "Buy"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default function ClientDesignsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [designs, setDesigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    house_type: "",
    design_style: "",
    min_floor_area: "",
    max_floor_area: "",
    min_lot_area: "",
    max_lot_area: "",
    min_budget: "",
    max_budget: "",
    lot_classification: "",
    zoning_type: "",
  });

  const fetchDesigns = async (customFilters = filters) => {
    try {
      let url = "projects/designs/?";
      Object.entries(customFilters).forEach(([key, value]) => {
        if (value) url += `${key}=${value}&`;
      });
      const response = await api.get(url);
      setDesigns(response.data);
    } catch (error) {
      console.error("Error fetching designs:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadInitialDesigns = async () => {
      try {
        let url = "projects/designs/?";
        Object.entries(filters).forEach(([key, value]) => {
          if (value) url += `${key}=${value}&`;
        });
        const response = await api.get(url);
        if (isMounted) {
          setDesigns(response.data);
        }
      } catch (error) {
        if (isMounted) {
          console.error("Error fetching designs:", error);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    loadInitialDesigns();

    return () => {
      isMounted = false;
    };
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDesigns();
  }, []);

  const applyFilters = () => {
    setShowFilters(false);
    setLoading(true);
    fetchDesigns(filters);
  };

  const resetFilters = () => {
    const emptyFilters = {
      house_type: "",
      design_style: "",
      min_floor_area: "",
      max_floor_area: "",
      min_lot_area: "",
      max_lot_area: "",
      min_budget: "",
      max_budget: "",
      lot_classification: "",
      zoning_type: "",
    };
    setFilters(emptyFilters);
    setShowFilters(false);
    setLoading(true);
    fetchDesigns(emptyFilters);
  };

  const handleChatDesigner = async (
    designerId: number,
    designerName: string,
    designInfo: any,
  ) => {
    if (designerId) {
      try {
        // 🔧 UPDATED: Safely get the first cover image for the chat payload
        const coverImg =
          Array.isArray(designInfo.cover_images) &&
          designInfo.cover_images.length > 0
            ? designInfo.cover_images[0]
            : designInfo.cover_image;

        const sharePayload = {
          id: designInfo.id,
          title: designInfo.project_title,
          cover_image: coverImg,
        };
        const messageString = `SHARE_DESIGN:${JSON.stringify(sharePayload)}`;

        await api.post("projects/chat/send/", {
          receiver_id: designerId,
          content: messageString,
        });
      } catch (error) {
        console.error("Failed to send design info to chat:", error);
      }

      router.push({
        pathname: "/(client-tabs)/chat/[userId]",
        params: {
          userId: designerId.toString(),
          userName: designerName,
        },
      });
    } else {
      Alert.alert("Error", "No designer assigned to this design.");
    }
  };

  if (loading && designs.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <StickyHeader
          firstName={user?.first_name || "User"}
          role="Client"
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
        firstName={user?.first_name || "User"}
        role="Client"
        profilePicture={user?.profile_picture}
      />

      <View style={styles.headerSection}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Design Catalog</Text>
          <TouchableOpacity
            style={styles.filterBtn}
            onPress={() => setShowFilters(true)}
          >
            <Ionicons name="options-outline" size={24} color="#22B8B2" />
          </TouchableOpacity>
        </View>
        <Text style={styles.headerSubtitle}>
          Browse pre-made designs from our professional designers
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
        {/* 🔧 UPDATED: Enhanced Empty State for Filtered Results */}
        {designs.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No Pre-Made Designs Found</Text>
            <Text style={styles.emptySubtitle}>
              We couldn`t find any designs matching your current filters. Try
              adjusting your criteria or clear them to see all available
              designs.
            </Text>
            <TouchableOpacity
              style={styles.clearFiltersBtn}
              onPress={resetFilters}
            >
              <Ionicons name="refresh-outline" size={16} color="#22B8B2" />
              <Text style={styles.clearFiltersBtnText}>Clear All Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.designsGrid}>
            {designs.map((design) => (
              <DesignCard
                key={design.id}
                design={design}
                onChat={handleChatDesigner}
                onNavigate={(id: string) =>
                  router.push({
                    pathname: "/(client-tabs)/design-detail/[id]",
                    params: { id: id.toString() },
                  })
                }
              />
            ))}
          </View>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Filters Modal */}
      <Modal
        visible={showFilters}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Designs</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.filterLabel}>House Type</Text>
              <FilterDropdown
                options={[
                  { label: "All", value: "" },
                  { label: "Single Detached", value: "single_detached" },
                  { label: "Duplex", value: "duplex" },
                  { label: "Townhouse", value: "townhouse" },
                  { label: "Bungalow", value: "bungalow" },
                  { label: "Condo Unit", value: "condo_unit" },
                ]}
                selectedValue={filters.house_type}
                onSelect={(val: string) =>
                  setFilters({ ...filters, house_type: val })
                }
              />

              <Text style={styles.filterLabel}>Design Style</Text>
              <FilterDropdown
                options={[
                  { label: "All", value: "" },
                  { label: "Modern", value: "modern" },
                  { label: "Minimalist", value: "minimalist" },
                  { label: "Tropical", value: "tropical" },
                  { label: "Industrial", value: "industrial" },
                  { label: "Scandinavian", value: "scandinavian" },
                  {
                    label: "Traditional Filipino",
                    value: "traditional_filipino",
                  },
                  { label: "Other", value: "other" },
                ]}
                selectedValue={filters.design_style}
                onSelect={(val: string) =>
                  setFilters({ ...filters, design_style: val })
                }
              />

              <Text style={styles.filterLabel}>Floor Area (sqm)</Text>
              <View style={styles.rangeInputRow}>
                <TextInput
                  style={styles.rangeInput}
                  placeholder="Min"
                  value={filters.min_floor_area}
                  onChangeText={(val: string) =>
                    setFilters({ ...filters, min_floor_area: val })
                  }
                  keyboardType="number-pad"
                />
                <Text style={styles.rangeSeparator}>to</Text>
                <TextInput
                  style={styles.rangeInput}
                  placeholder="Max"
                  value={filters.max_floor_area}
                  onChangeText={(val: string) =>
                    setFilters({ ...filters, max_floor_area: val })
                  }
                  keyboardType="number-pad"
                />
              </View>

              <Text style={styles.filterLabel}>Lot Area (sqm)</Text>
              <View style={styles.rangeInputRow}>
                <TextInput
                  style={styles.rangeInput}
                  placeholder="Min"
                  value={filters.min_lot_area}
                  onChangeText={(val: string) =>
                    setFilters({ ...filters, min_lot_area: val })
                  }
                  keyboardType="number-pad"
                />
                <Text style={styles.rangeSeparator}>to</Text>
                <TextInput
                  style={styles.rangeInput}
                  placeholder="Max"
                  value={filters.max_lot_area}
                  onChangeText={(val: string) =>
                    setFilters({ ...filters, max_lot_area: val })
                  }
                  keyboardType="number-pad"
                />
              </View>

              <Text style={styles.filterLabel}>Budget (₱)</Text>
              <View style={styles.rangeInputRow}>
                <TextInput
                  style={styles.rangeInput}
                  placeholder="Min"
                  value={filters.min_budget}
                  onChangeText={(val: string) =>
                    setFilters({ ...filters, min_budget: val })
                  }
                  keyboardType="number-pad"
                />
                <Text style={styles.rangeSeparator}>to</Text>
                <TextInput
                  style={styles.rangeInput}
                  placeholder="Max"
                  value={filters.max_budget}
                  onChangeText={(val: string) =>
                    setFilters({ ...filters, max_budget: val })
                  }
                  keyboardType="number-pad"
                />
              </View>

              <Text style={styles.filterLabel}>Lot Classification</Text>
              <FilterDropdown
                options={[
                  { label: "All", value: "" },
                  { label: "Interior Lot", value: "interior_lot" },
                  { label: "Corner Lot", value: "corner_lot" },
                  { label: "Cul-de-sac", value: "cul_de_sac" },
                ]}
                selectedValue={filters.lot_classification}
                onSelect={(val: string) =>
                  setFilters({ ...filters, lot_classification: val })
                }
              />

              <Text style={styles.filterLabel}>Zoning Type</Text>
              <FilterDropdown
                options={[
                  { label: "All", value: "" },
                  { label: "Residential", value: "residential" },
                  { label: "Commercial", value: "commercial" },
                  { label: "Agricultural", value: "agricultural" },
                  { label: "Industrial", value: "industrial" },
                  { label: "Mixed-Use", value: "mixed_use" },
                ]}
                selectedValue={filters.zoning_type}
                onSelect={(val: string) =>
                  setFilters({ ...filters, zoning_type: val })
                }
              />
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.resetBtn} onPress={resetFilters}>
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applyFilters}>
                <Text style={styles.applyBtnText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const FilterDropdown = ({
  options,
  selectedValue,
  onSelect,
}: {
  options: { label: string; value: string }[];
  selectedValue: string;
  onSelect: (val: string) => void;
}) => (
  <View style={styles.dropdownContainer}>
    {options.map((option) => (
      <TouchableOpacity
        key={option.value}
        style={[
          styles.dropdownOption,
          selectedValue === option.value && styles.dropdownOptionActive,
        ]}
        onPress={() => onSelect(option.value)}
      >
        <Text
          style={[
            styles.dropdownOptionText,
            selectedValue === option.value && styles.dropdownOptionTextActive,
          ]}
        >
          {option.label}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
);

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
  filterBtn: { padding: 8 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },

  // 🔧 UPDATED: Enhanced Empty State Styles
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginTop: 16,
    marginBottom: 8,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  clearFiltersBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDFA",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#22B8B2",
    gap: 8,
  },
  clearFiltersBtnText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
  },

  designsGrid: {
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
    shadowRadius: 5,
    elevation: 2,
  },
  cardTouchable: { flex: 1 },
  cardImageContainer: {
    height: 150,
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
  priceBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "#22b836",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    zIndex: 10,
  },
  priceBadgeText: {
    fontSize: 11,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },

  designerBadge: {
    position: "absolute",
    bottom: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    zIndex: 10,
  },
  designerBadgeText: {
    fontSize: 10,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },

  soldOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 20,
  },
  soldOverlayText: {
    fontSize: 16,
    fontFamily: "Inter-ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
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

  cardContent: { padding: 12 },
  cardTitle: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 8,
  },
  cardMeta: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  cardMetaText: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginLeft: 6,
  },

  cardActions: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "#F8F9FB",
    borderWidth: 1,
    borderColor: "#1F3A5F",
    gap: 4,
  },
  buyButton: {
    backgroundColor: "#22B8B2",
    borderColor: "#22B8B2",
  },
  soldButtonCard: {
    backgroundColor: "#9CA3AF",
    borderColor: "#9CA3AF",
  },
  actionButtonText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
  },
  actionButtonTextWhite: {
    color: "#FFFFFF",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  filterLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
    marginTop: 16,
  },
  dropdownContainer: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  dropdownOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  dropdownOptionActive: { backgroundColor: "#22B8B2", borderColor: "#22B8B2" },
  dropdownOptionText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
  },
  dropdownOptionTextActive: { color: "#FFFFFF" },
  rangeInputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rangeInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
  },
  rangeSeparator: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
  },
  modalButtons: { flexDirection: "row", gap: 12, marginTop: 20 },
  resetBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
  },
  resetBtnText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
  },
  applyBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#22B8B2",
    alignItems: "center",
  },
  applyBtnText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
