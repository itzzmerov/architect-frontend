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
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../../store/authStore";
import api from "../../../utils/api";
import { formatBudget } from "../../../utils/formatters";

export default function DesignerDesignDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user } = useAuthStore();

  const [design, setDesign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchDesign = async () => {
      try {
        const response = await api.get(`projects/designer/designs/${id}/`);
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

    fetchDesign();

    return () => {
      isMounted = false;
    };
  }, [id]);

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
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [design]);

  const handleEdit = () => {
    router.push({
      pathname: "/(designer-tabs)/upload-design",
      params: { id: id?.toString(), edit: "true" },
    });
  };

  const handleToggleActive = async () => {
    if (!design) return;
    const newIsActive = !design.is_active;
    const newStatus = newIsActive ? "active" : "inactive";

    try {
      await api.patch(`projects/designer/designs/${design.id}/`, {
        is_active: newIsActive,
      });
      Alert.alert("Success", `Design marked as ${newStatus}.`);

      setDesign((prev: any) =>
        prev ? { ...prev, is_active: newIsActive } : null,
      );
    } catch (error) {
      console.error("Toggle error:", error);
      Alert.alert("Error", "Failed to update design status.");
    }
  };

  const handleViewAR = () => {
    if (design.design_file) {
      router.push({
        pathname: "/(designer-tabs)/view-ar",
        params: {
          modelUrl: design.design_file,
          projectTitle: design.project_title,
        },
      });
    } else {
      Alert.alert(
        "No 3D Model",
        "Please edit the design to upload a .glb file first.",
      );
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

  const images =
    getArrayData(design.cover_images).length > 0
      ? getArrayData(design.cover_images)
      : design.cover_image
        ? [design.cover_image]
        : [];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Design Details</Text>
        {!design.is_sold && (
          <TouchableOpacity onPress={handleEdit} style={styles.editBtn}>
            <Ionicons name="create-outline" size={22} color="#22B8B2" />
          </TouchableOpacity>
        )}
        {design.is_sold && <View style={{ width: 30 }} />}
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* 🔧 UPDATED: Prominent Cover Image Carousel */}
        <View style={styles.coverContainer}>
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

        <View style={styles.statusContainer}>
          {design.is_sold ? (
            <View style={[styles.statusBadge, styles.soldBadge]}>
              <Ionicons name="checkmark-circle" size={14} color="#DC2626" />
              <Text style={[styles.statusText, styles.soldText]}>Sold</Text>
            </View>
          ) : (
            <View
              style={[
                styles.statusBadge,
                design.is_active ? styles.activeBadge : styles.inactiveBadge,
              ]}
            >
              <Ionicons
                name={design.is_active ? "eye-outline" : "eye-off-outline"}
                size={14}
                color={design.is_active ? "#059669" : "#6B7280"}
              />
              <Text
                style={[
                  styles.statusText,
                  design.is_active ? styles.activeText : styles.inactiveText,
                ]}
              >
                {design.is_active
                  ? "Active & Visible to Clients"
                  : "Hidden from Clients"}
              </Text>
            </View>
          )}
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
                onPress={handleViewAR}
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
              <TouchableOpacity
                style={styles.editBtnOutline}
                onPress={handleEdit}
              >
                <Ionicons name="create-outline" size={16} color="#22B8B2" />
                <Text style={styles.editBtnOutlineText}>
                  Edit Design to Upload
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {design.is_sold && design.sold_to_name && (
          <View style={[styles.section, styles.soldSection]}>
            <Text style={styles.sectionTitle}>Sale Information</Text>
            <View style={styles.soldInfoRow}>
              <Ionicons name="person-circle" size={24} color="#22B8B2" />
              <View style={styles.soldInfoText}>
                <Text style={styles.soldInfoLabel}>Purchased by</Text>
                <Text style={styles.soldInfoValue}>{design.sold_to_name}</Text>
              </View>
            </View>
            {design.sold_date && (
              <View style={styles.soldInfoRow}>
                <Ionicons name="calendar" size={24} color="#22B8B2" />
                <View style={styles.soldInfoText}>
                  <Text style={styles.soldInfoLabel}>Sold on</Text>
                  <Text style={styles.soldInfoValue}>
                    {formatDate(design.sold_date)}
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* 🔧 UPDATED: Removed Storeys & Rooms, kept Floor Area */}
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

          {/* 🔧 UPDATED: Display spatial requirements with their counts */}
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
            <Text style={styles.sectionTitle}>Estimated Budget</Text>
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

      {/* 🔧 UPDATED: Action Bar with quick-access View AR button */}
      {!design.is_sold && (
        <View style={styles.actionBar}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              design.is_active ? styles.hideBtn : styles.showBtn,
            ]}
            onPress={handleToggleActive}
          >
            <Ionicons
              name={design.is_active ? "eye-off-outline" : "eye-outline"}
              size={20}
              color="#FFFFFF"
            />
            <Text style={styles.toggleBtnText}>
              {design.is_active ? "Hide" : "Show"}
            </Text>
          </TouchableOpacity>

          {design.design_file && (
            <TouchableOpacity
              style={styles.viewArBtnAction}
              onPress={handleViewAR}
            >
              <Ionicons name="cube" size={20} color="#FFFFFF" />
              <Text style={styles.viewArBtnActionText}>View AR</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.editBtnLarge} onPress={handleEdit}>
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
            <Text style={styles.editBtnLargeText}>Edit</Text>
          </TouchableOpacity>
        </View>
      )}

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
  editBtn: { padding: 4 },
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

  statusContainer: { paddingHorizontal: 20, paddingTop: 16 },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: "flex-start",
    gap: 6,
  },
  activeBadge: { backgroundColor: "#D1FAE5" },
  inactiveBadge: { backgroundColor: "#F3F4F6" },
  soldBadge: { backgroundColor: "#FEE2E2" },
  statusText: { fontSize: 12, fontFamily: "Inter-SemiBold" },
  activeText: { color: "#059669" },
  inactiveText: { color: "#6B7280" },
  soldText: { color: "#DC2626" },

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
  soldSection: {
    borderLeftWidth: 4,
    borderLeftColor: "#22B8B2",
  },
  soldInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  soldInfoText: { flex: 1 },
  soldInfoLabel: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 2,
  },
  soldInfoValue: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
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
    gap: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    gap: 8,
  },
  hideBtn: { backgroundColor: "#F59E0B" },
  showBtn: { backgroundColor: "#10B981" },
  toggleBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },

  viewArBtnAction: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#1F3A5F",
    gap: 8,
  },
  viewArBtnActionText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },

  editBtnLarge: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
    gap: 8,
  },
  editBtnLargeText: {
    fontSize: 13,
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
  editBtnOutline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#22B8B2",
    gap: 6,
  },
  editBtnOutlineText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
  },
});
