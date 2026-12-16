import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../../store/authStore";
import api from "../../../utils/api";
import { formatBudget } from "../../../utils/formatters";

// Helper function to format price (e.g., 6K, 6.5K, 999)
const formatK = (val: number | null | undefined): string => {
  if (val == null || val === 0) return "0";
  if (val < 1000) return val.toString();
  const k = val / 1000;
  return k % 1 === 0 ? `${k}K` : `${k.toFixed(1)}K`;
};

export default function DesignDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user } = useAuthStore();
  const [design, setDesign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [priceOffered, setPriceOffered] = useState("");
  const [purchaseMessage, setPurchaseMessage] = useState("");
  const [isRequesting, setIsRequesting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // 🔧 NEW: Helper to safely parse arrays that might be stored as JSON strings
  const getArrayData = (val: any) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === "string") {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  // 🔧 NEW: Helper to format spatial requirements with their counts
  const getFormattedSpatialReqs = () => {
    const reqs = getArrayData(design?.spatial_requirements);
    let counts: Record<string, string> = {};

    if (design?.spatial_counts) {
      if (typeof design.spatial_counts === "string") {
        try {
          counts = JSON.parse(design.spatial_counts);
        } catch (e) {
          counts = {};
        }
      } else {
        counts = design.spatial_counts;
      }
    }

    return reqs.map((req: string) => {
      const count = counts[req];
      return count ? `${req}: ${count}` : req;
    });
  };

  useEffect(() => {
    let isMounted = true;

    const fetchDesignData = async () => {
      try {
        const response = await api.get(`projects/designs/${id}/`);
        if (isMounted) {
          setDesign(response.data);
        }
      } catch (error) {
        if (isMounted) {
          console.error("Error fetching design:", error);
          Alert.alert("Error", "Failed to load design details.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDesignData();

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    // 🔧 UPDATED: Safely parse cover_images to handle potential JSON string returns
    const parsedImages = getArrayData(design?.cover_images);
    const images =
      parsedImages.length > 0
        ? parsedImages
        : design?.cover_image
          ? [design.cover_image]
          : [];

    if (images.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % images.length);
      }, 5000); // 5 seconds
      return () => clearInterval(interval);
    }
  }, [design]);

  const handleContactDesigner = async () => {
    if (design?.designer) {
      try {
        // 🔧 UPDATED: Safely get the first cover image for the chat payload
        const parsedImages = getArrayData(design.cover_images);
        const coverImg =
          parsedImages.length > 0 ? parsedImages[0] : design.cover_image;

        const sharePayload = {
          id: design.id,
          title: design.project_title,
          cover_image: coverImg,
        };
        const messageString = `SHARE_DESIGN:${JSON.stringify(sharePayload)}`;

        await api.post("projects/chat/send/", {
          receiver_id: parseInt(design.designer.toString()),
          content: messageString,
        });
      } catch (error) {
        console.error("Failed to send design info to chat:", error);
      }

      router.push({
        pathname: "/(client-tabs)/chat/[userId]",
        params: {
          userId: design.designer.toString(),
          userName: design.designer_name,
        },
      });
    } else {
      Alert.alert("Error", "No designer assigned to this design.");
    }
  };

  const handleRequestPurchase = async () => {
    if (!priceOffered.trim()) {
      Alert.alert(
        "Missing Information",
        "Please enter a price offered for this design.",
      );
      return;
    }

    setIsRequesting(true);
    try {
      await api.post(`projects/designs/${id}/request-purchase/`, {
        price_offered: parseFloat(priceOffered),
        message: purchaseMessage,
      });
      Alert.alert(
        "Request Sent!",
        "The designer will review your request. You will be notified when they respond.",
        [
          {
            text: "OK",
            onPress: () => {
              setShowPurchaseModal(false);
              setPurchaseMessage("");
              setPriceOffered("");
            },
          },
        ],
      );
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.detail || "Failed to send request.";
      Alert.alert("Error", errorMsg);
    } finally {
      setIsRequesting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      </SafeAreaView>
    );
  }

  if (!design) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <Text>Design not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  // 🔧 UPDATED: Safely parse cover_images for the main render
  const images =
    getArrayData(design.cover_images).length > 0
      ? getArrayData(design.cover_images)
      : design.cover_image
        ? [design.cover_image]
        : [];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Design Details</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.coverContainer}>
          {!design.is_sold && (design.price_min || design.price_max) && (
            <View style={styles.priceBadge}>
              <Text style={styles.priceBadgeText}>
                ₱{formatK(design.price_min)} - ₱{formatK(design.price_max)}
              </Text>
            </View>
          )}

          {images.length > 0 ? (
            <>
              <TouchableOpacity
                onPress={() => setPreviewImage(images[currentIndex])}
                activeOpacity={0.9}
              >
                <Image
                  source={{ uri: images[currentIndex] }}
                  style={styles.coverImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>

              {images.length > 1 && (
                <>
                  <TouchableOpacity
                    style={styles.carouselButton}
                    onPress={() =>
                      setCurrentIndex((prev) =>
                        prev === 0 ? images.length - 1 : prev - 1,
                      )
                    }
                  >
                    <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.carouselButton, styles.carouselButtonRight]}
                    onPress={() =>
                      setCurrentIndex((prev) => (prev + 1) % images.length)
                    }
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={24}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>
                </>
              )}
            </>
          ) : (
            <View style={styles.coverPlaceholder}>
              <Ionicons name="home-outline" size={60} color="#D1D5DB" />
            </View>
          )}

          {design.is_sold && (
            <View style={styles.soldBadge}>
              <Text style={styles.soldBadgeText}>SOLD</Text>
            </View>
          )}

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

        <View style={styles.designerCard}>
          <View style={styles.designerInfo}>
            {design.designer_profile_picture ? (
              <Image
                source={{ uri: design.designer_profile_picture }}
                style={styles.designerAvatar}
              />
            ) : (
              <View style={styles.designerAvatarPlaceholder}>
                <Ionicons name="person" size={24} color="#FFFFFF" />
              </View>
            )}
            <View style={styles.designerTextContainer}>
              <Text style={styles.designerName}>{design.designer_name}</Text>
              <Text style={styles.designerRole}>Professional Designer</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.contactBtn}
            onPress={handleContactDesigner}
          >
            <Ionicons name="chatbubble-outline" size={16} color="#1F3A5F" />
            <Text style={styles.contactBtnText}>Chat</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.designTitle}>{design.project_title}</Text>
        </View>

        {/* 🔧 UPDATED: Prominent 3D Design File Preview Card */}
        {design.design_file ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3D Design File</Text>
            <View style={styles.filePreviewCard}>
              <View style={styles.fileIconBoxLarge}>
                <Ionicons name="cube" size={48} color="#22B8B2" />
              </View>
              <Text style={styles.fileNameTextLarge} numberOfLines={2}>
                {design.design_file.split("/").pop() || "3D Model.glb"}
              </Text>
              <TouchableOpacity
                style={styles.viewArBtnLarge}
                onPress={() => {
                  router.push({
                    pathname: "/(client-tabs)/view-ar",
                    params: {
                      modelUrl: design.design_file,
                      projectTitle: design.project_title,
                    },
                  });
                }}
              >
                <Ionicons name="cube" size={20} color="#FFFFFF" />
                <Text style={styles.viewArBtnTextLarge}>View in AR</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3D Design File</Text>
            <View style={styles.filePreviewCard}>
              <Ionicons name="alert-circle-outline" size={48} color="#9CA3AF" />
              <Text style={styles.noFileText}>No 3D model uploaded yet.</Text>
            </View>
          </View>
        )}

        {/* 🔧 UPDATED: Removed Storeys & Rooms, added smart Spatial Requirements display */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Design Specifications</Text>
          <View style={styles.specsGrid}>
            <SpecItem
              icon="home-outline"
              label="House Type"
              value={
                design.house_type_display ||
                design.house_type?.replace(/_/g, " ") ||
                "N/A"
              }
            />
            <SpecItem
              icon="color-palette-outline"
              label="House Style"
              value={
                design.house_style_display ||
                design.house_style?.replace(/_/g, " ") ||
                design.design_style_display ||
                "N/A"
              }
            />
            <SpecItem
              icon="resize-outline"
              label="Floor Area"
              value={`${design.floor_area || "N/A"} sqm`}
            />
          </View>

          {getFormattedSpatialReqs().length > 0 && (
            <>
              <Text style={styles.subLabel}>Spatial Requirements</Text>
              <View style={styles.terrainTags}>
                {getFormattedSpatialReqs().map((req: string, index: number) => (
                  <View key={index} style={styles.terrainTag}>
                    <Text style={styles.terrainTagText}>{req}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>

        {/* 🔧 NEW: Design Preferences Section */}
        {getArrayData(design.design_preferences).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Design Preferences</Text>
            <View style={styles.terrainTags}>
              {getArrayData(design.design_preferences).map(
                (pref: string, index: number) => (
                  <View key={index} style={styles.terrainTag}>
                    <Text style={styles.terrainTagText}>{pref}</Text>
                  </View>
                ),
              )}
            </View>
          </View>
        )}

        {design.budget_min && design.budget_max && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Estimated Construction Budget
            </Text>
            <View style={styles.budgetBox}>
              <Ionicons name="cash-outline" size={20} color="#22B8B2" />
              <Text style={styles.budgetText}>
                ₱{formatBudget(design.budget_min)} - ₱
                {formatBudget(design.budget_max)}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lot Information</Text>
          <View style={styles.specsGrid}>
            <SpecItem
              icon="map-outline"
              label="Lot Area"
              value={`${design.lot_area_min || "N/A"} - ${design.lot_area_max || "N/A"} sqm`}
            />
            {design.lot_classification_display && (
              <SpecItem
                icon="locate-outline"
                label="Classification"
                value={design.lot_classification_display}
              />
            )}
            {design.zoning_type_display && (
              <SpecItem
                icon="business-outline"
                label="Zoning"
                value={design.zoning_type_display}
              />
            )}
          </View>
          {design.terrain_types && design.terrain_types.length > 0 && (
            <>
              <Text style={styles.subLabel}>Suitable Terrain</Text>
              <View style={styles.terrainTags}>
                {getArrayData(design.terrain_types).map(
                  (terrain: string, index: number) => (
                    <View key={index} style={styles.terrainTag}>
                      <Text style={styles.terrainTagText}>{terrain}</Text>
                    </View>
                  ),
                )}
              </View>
            </>
          )}
        </View>
        <View style={{ height: 120 }} />
      </ScrollView>

      <View style={styles.actionBar}>
        {design.is_sold ? (
          <View style={styles.soldButton}>
            <Ionicons name="lock-closed-outline" size={20} color="#FFFFFF" />
            <Text style={styles.soldButtonText}>This Design is Sold</Text>
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={styles.chatActionBtn}
              onPress={handleContactDesigner}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#1F3A5F" />
              <Text style={styles.chatActionBtnText}>Chat Designer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.buyBtn}
              onPress={() => setShowPurchaseModal(true)}
            >
              <Ionicons name="cart-outline" size={20} color="#FFFFFF" />
              <Text style={styles.buyBtnText}>Request to Buy</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <Modal
        visible={showPurchaseModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPurchaseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request to Buy</Text>
              <TouchableOpacity onPress={() => setShowPurchaseModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDescription}>
              Send your price offer and a message to the designer. You can
              mention your lot details or any initial questions.
            </Text>

            <Text style={styles.inputLabel}>Price Offered (₱) *</Text>
            <TextInput
              style={styles.priceInput}
              placeholder="e.g., 5000"
              placeholderTextColor="#9CA3AF"
              value={priceOffered}
              onChangeText={setPriceOffered}
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Additional Notes (Optional)</Text>
            <TextInput
              style={styles.messageInput}
              placeholder="Hi, I'm interested in this design. My lot is..."
              placeholderTextColor="#9CA3AF"
              value={purchaseMessage}
              onChangeText={setPurchaseMessage}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[
                styles.submitBtn,
                isRequesting && styles.submitBtnDisabled,
              ]}
              onPress={handleRequestPurchase}
              disabled={isRequesting}
            >
              {isRequesting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>Send Request</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!previewImage}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.previewOverlay}>
          <TouchableOpacity
            style={styles.previewCloseBtn}
            onPress={() => setPreviewImage(null)}
          >
            <Ionicons name="close-circle" size={44} color="#FFFFFF" />
          </TouchableOpacity>
          {previewImage && (
            <Image
              source={{ uri: previewImage }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const SpecItem = ({
  icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: string;
}) => (
  <View style={styles.specItem}>
    <Ionicons name={icon} size={20} color="#22B8B2" />
    <Text style={styles.specLabel}>{label}</Text>
    <Text style={styles.specValue} numberOfLines={1}>
      {value || "N/A"}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backBtn: { padding: 4 },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  scrollView: { flex: 1 },
  coverContainer: {
    height: 250,
    backgroundColor: "#F3F4F6",
    position: "relative",
  },
  coverImage: { width: "100%", height: "100%" },
  coverPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  carouselButton: {
    position: "absolute",
    top: "50%",
    marginTop: -16,
    left: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  carouselButtonRight: {
    left: "auto",
    right: 12,
  },

  paginationContainer: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  paginationDotActive: {
    backgroundColor: "#FFFFFF",
    width: 20,
  },

  priceBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    backgroundColor: "#22b836",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    zIndex: 10,
  },
  priceBadgeText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },

  soldBadge: {
    position: "absolute",
    top: 16,
    left: 16,
    backgroundColor: "#EF4444",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 10,
  },
  soldBadgeText: {
    fontSize: 14,
    fontFamily: "Inter-ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 1,
  },

  designerCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  designerInfo: { flexDirection: "row", alignItems: "center", flex: 1 },
  designerAvatar: { width: 48, height: 48, borderRadius: 24, marginRight: 12 },
  designerAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  designerTextContainer: { flex: 1 },
  designerName: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
  },
  designerRole: { fontSize: 12, fontFamily: "Inter-Regular", color: "#6B7280" },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#22B8B2",
    gap: 4,
  },
  contactBtnText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
  },

  section: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  designTitle: {
    fontSize: 22,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    textTransform: "uppercase",
    marginBottom: 16,
  },
  subLabel: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
    marginTop: 16,
    marginBottom: 8,
  },

  specsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  specItem: {
    width: "47%",
    backgroundColor: "#F9FAFB",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  specLabel: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 4,
  },
  specValue: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginTop: 2,
  },

  budgetBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDFA",
    padding: 16,
    borderRadius: 12,
    gap: 10,
  },
  budgetText: { fontSize: 16, fontFamily: "Inter-SemiBold", color: "#0F766E" },

  terrainTags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  terrainTag: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  terrainTagText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
    textTransform: "capitalize",
  },

  actionBar: {
    flexDirection: "row",
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    gap: 12,
  },
  chatActionBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#F8F9FB",
    borderWidth: 1,
    borderColor: "#1F3A5F",
    gap: 8,
  },
  chatActionBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
  },
  buyBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
    gap: 8,
  },
  buyBtnText: { fontSize: 15, fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  soldButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#9CA3AF",
    gap: 8,
  },
  soldButtonText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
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
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  modalDescription: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 16,
    lineHeight: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
    marginTop: 8,
  },
  priceInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 16,
    backgroundColor: "#F9FAFB",
  },
  messageInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    minHeight: 100,
    marginBottom: 20,
    textAlignVertical: "top",
    backgroundColor: "#F9FAFB",
  },

  submitBtn: {
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: "#22B8B2",
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnDisabled: { backgroundColor: "#9CA3AF" },
  submitBtnText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },

  previewOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  previewCloseBtn: { position: "absolute", top: 50, right: 20, zIndex: 10 },
  previewImage: { width: "100%", height: "80%" },

  // 🔧 NEW: Prominent 3D File Preview Card Styles
  filePreviewCard: {
    alignItems: "center",
    padding: 24,
    backgroundColor: "#F0FDFA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#22B8B2",
    borderStyle: "dashed",
  },
  fileIconBoxLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  fileNameTextLarge: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    textAlign: "center",
    marginBottom: 20,
    width: "100%",
  },
  viewArBtnLarge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#22B8B2",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    gap: 8,
    width: "100%",
  },
  viewArBtnTextLarge: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  noFileText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 16,
  },
});
