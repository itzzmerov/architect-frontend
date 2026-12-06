import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import api from "../../utils/api";
import { useAuthStore } from "../../store/authStore";
import StickyHeader from "../../components/StickyHeader";
import CustomDropdown from "../../components/auth/CustomDropdown";

// 🔧 NEW: Extract initial state to a constant for easy resetting
const INITIAL_FORM_DATA = {
  project_title: "",
  cover_images: [] as string[],
  design_file: "",
  house_type: "",
  num_storeys: "1",
  num_rooms: "1",
  design_style: "",
  floor_area: "",
  budget_min: "",
  budget_max: "",
  price_min: "",
  price_max: "",
  lot_area_min: "",
  lot_area_max: "",
  lot_classification: "",
  terrain_types: [] as string[],
  zoning_type: "",
  is_active: true,
};

export default function UploadDesignScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuthStore();
  const isEditing = params.edit === "true";
  const designId = params.id;

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditing);
  const [uploadingCovers, setUploadingCovers] = useState(false);
  const [uploadingDesignFile, setUploadingDesignFile] = useState(false);

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  // 🔧 NEW: Ref to control the ScrollView
  const scrollViewRef = useRef<ScrollView>(null);

  const prevIsEditing = useRef(isEditing);

  useEffect(() => {
    // Only reset the form if we transitioned from editing (true) to creating new (false)
    // This prevents calling setState on the initial mount, which causes the cascade warning
    if (prevIsEditing.current === true && isEditing === false) {
      setFormData(INITIAL_FORM_DATA);
    }
    prevIsEditing.current = isEditing;
  }, [isEditing]);

  // 🔧 NEW: Scroll to top when the form is ready (handles both new design mount and edit data load)
  useEffect(() => {
    if (!initialLoading) {
      // Small timeout ensures the layout has fully rendered before scrolling
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: false });
      }, 50);
    }
  }, [initialLoading]);

  const getDisplayLabel = (value: string, options: string[]): string => {
    if (!value) return "";
    const found = options.find(
      (opt) => opt.toLowerCase().replace(/[-\s]/g, "_") === value,
    );
    return found || "";
  };

  const houseTypeOptions = [
    "Single Detached",
    "Duplex",
    "Townhouse",
    "Bungalow",
    "Condo Unit",
  ];
  const designStyleOptions = [
    "Modern",
    "Minimalist",
    "Tropical",
    "Industrial",
    "Scandinavian",
    "Traditional Filipino",
    "Other",
  ];
  const lotClassificationOptions = ["Interior Lot", "Corner Lot", "Cul-de-sac"];
  const zoningTypeOptions = [
    "Residential",
    "Commercial",
    "Agricultural",
    "Industrial",
    "Mixed-Use",
  ];

  useEffect(() => {
    let isMounted = true;

    const fetchDesignData = async () => {
      if (!isEditing || !designId) return;

      try {
        const response = await api.get(
          `projects/designer/designs/${designId}/`,
        );
        const data = response.data;

        if (isMounted) {
          setFormData({
            project_title: data.project_title || "",
            cover_images: Array.isArray(data.cover_images)
              ? data.cover_images
              : data.cover_image
                ? [data.cover_image]
                : [],
            design_file: data.design_file || "",
            house_type: data.house_type || "",
            num_storeys: data.num_storeys?.toString() || "1",
            num_rooms: data.num_rooms?.toString() || "1",
            design_style: data.design_style || "",
            floor_area: data.floor_area?.toString() || "",
            budget_min: data.budget_min?.toString() || "",
            budget_max: data.budget_max?.toString() || "",
            price_min: data.price_min?.toString() || "",
            price_max: data.price_max?.toString() || "",
            lot_area_min: data.lot_area_min?.toString() || "",
            lot_area_max: data.lot_area_max?.toString() || "",
            lot_classification: data.lot_classification || "",
            terrain_types: data.terrain_types || [],
            zoning_type: data.zoning_type || "",
            is_active: data.is_active,
          });
        }
      } catch (error) {
        if (isMounted) {
          Alert.alert("Error", "Failed to load design.");
          router.back();
        }
      } finally {
        if (isMounted) {
          setInitialLoading(false);
        }
      }
    };

    fetchDesignData();

    return () => {
      isMounted = false;
    };
  }, [isEditing, designId, router]);

  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const uploadFileToBackend = async (
    uri: string,
    fileName: string,
    mimeType: string,
    docType: string,
  ): Promise<string | null> => {
    try {
      const formDataObj = new FormData();
      formDataObj.append("document", {
        uri,
        type: mimeType,
        name: fileName,
      } as any);
      formDataObj.append("document_type", docType);

      const response = await api.post(
        "projects/upload-project-image/",
        formDataObj,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      return response.data.url;
    } catch (error) {
      console.error("Upload error:", error);
      return null;
    }
  };

  const handlePickCoverImages = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission Required", "Camera roll access is required.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setUploadingCovers(true);
      try {
        const uploadPromises = result.assets.map((asset) =>
          uploadFileToBackend(
            asset.uri,
            asset.fileName || "image.jpg",
            asset.mimeType || "image/jpeg",
            "pre_made_design_cover",
          ),
        );

        const newUrls = await Promise.all(uploadPromises);
        const validUrls = newUrls.filter((url): url is string => url !== null);

        if (validUrls.length > 0) {
          updateField("cover_images", [...formData.cover_images, ...validUrls]);
        } else {
          Alert.alert("Error", "Failed to upload one or more cover images.");
        }
      } catch (error) {
        console.error("Batch upload error:", error);
        Alert.alert("Error", "An error occurred while uploading images.");
      } finally {
        setUploadingCovers(false);
      }
    }
  };

  const removeCoverImage = (indexToRemove: number) => {
    const newImages = formData.cover_images.filter(
      (_, index) => index !== indexToRemove,
    );
    updateField("cover_images", newImages);
  };

  const handlePickDesignFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["model/gltf-binary", "application/octet-stream", "*/*"],
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return;
    }

    const asset = result.assets[0];
    setUploadingDesignFile(true);

    const url = await uploadFileToBackend(
      asset.uri,
      asset.name || "house_model.glb",
      asset.mimeType || "application/octet-stream",
      "pre_made_design_file",
    );

    if (url) {
      updateField("design_file", url);
    } else {
      Alert.alert("Error", "Failed to upload 3D design file.");
    }
    setUploadingDesignFile(false);
  };

  const toggleTerrain = (terrain: string) => {
    const current = formData.terrain_types;
    if (current.includes(terrain)) {
      updateField(
        "terrain_types",
        current.filter((t) => t !== terrain),
      );
    } else {
      updateField("terrain_types", [...current, terrain]);
    }
  };

  const validateForm = () => {
    if (!formData.project_title.trim()) {
      Alert.alert("Error", "Please enter a project title.");
      return false;
    }
    if (
      !formData.floor_area ||
      !formData.lot_area_min ||
      !formData.lot_area_max
    ) {
      Alert.alert("Error", "Please fill in all area specifications.");
      return false;
    }
    if (!formData.house_type || !formData.design_style) {
      Alert.alert("Error", "Please select house type and design style.");
      return false;
    }
    if (formData.cover_images.length === 0) {
      Alert.alert("Error", "Please upload at least one cover image.");
      return false;
    }
    if (!formData.design_file) {
      Alert.alert("Error", "Please upload a 3D design file (.glb).");
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setLoading(true);
    try {
      const payload = {
        ...formData,
        floor_area: parseFloat(formData.floor_area),
        lot_area_min: parseFloat(formData.lot_area_min),
        lot_area_max: parseFloat(formData.lot_area_max),
        num_storeys: parseInt(formData.num_storeys),
        num_rooms: parseInt(formData.num_rooms),
        budget_min: formData.budget_min
          ? parseFloat(formData.budget_min)
          : null,
        budget_max: formData.budget_max
          ? parseFloat(formData.budget_max)
          : null,
        price_min: formData.price_min ? parseFloat(formData.price_min) : null,
        price_max: formData.price_max ? parseFloat(formData.price_max) : null,
        lot_classification: formData.lot_classification || null,
        zoning_type: formData.zoning_type || null,
      };

      if (isEditing) {
        await api.patch(`projects/designer/designs/${designId}/`, payload);
        Alert.alert("Success", "Design updated successfully!");
      } else {
        await api.post("projects/designer/designs/", payload);
        Alert.alert("Success", "Design published successfully!");

        // Explicitly reset the form to a clean state after successful creation
        setFormData(INITIAL_FORM_DATA);
      }

      router.back();
    } catch (error: any) {
      console.error("Submit error:", error);
      const errorMsg = error.response?.data?.detail || "Failed to save design.";
      Alert.alert("Error", errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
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

  const terrainOptions = [
    { label: "Flat", value: "flat" },
    { label: "Sloping", value: "sloping" },
    { label: "Irregular Shape", value: "irregular_shape" },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StickyHeader
        firstName={user?.first_name || "Designer"}
        role="Designer"
        profilePicture={user?.profile_picture}
      />

      <View style={styles.pageHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>
          {isEditing ? "Edit Design" : "Publish New Design"}
        </Text>
        <View style={{ width: 32 }} />
      </View>

      {/* 🔧 UPDATED: Added ref to ScrollView */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Cover Images Grid Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cover Images *</Text>
          <Text style={styles.helperText}>
            Upload one or more high-quality images to showcase your design.
          </Text>

          <View style={styles.coverImagesGrid}>
            {formData.cover_images.map((uri, index) => (
              <View key={index} style={styles.coverImageItem}>
                <Image source={{ uri }} style={styles.coverImagePreview} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeCoverImage(index)}
                >
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}

            <TouchableOpacity
              style={[
                styles.addImageButton,
                uploadingCovers && styles.btnDisabled,
              ]}
              onPress={handlePickCoverImages}
              disabled={uploadingCovers}
            >
              {uploadingCovers ? (
                <ActivityIndicator color="#22B8B2" />
              ) : (
                <>
                  <Ionicons
                    name="add-circle-outline"
                    size={32}
                    color="#22B8B2"
                  />
                  <Text style={styles.addImageText}>Add Image</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 3D Design File Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3D Design File (.glb) *</Text>
          <Text style={styles.helperText}>
            Upload the actual 3D house model. Clients and designers will be able
            to view and interact with this in AR.
          </Text>
          {formData.design_file ? (
            <View style={styles.filePreviewRow}>
              <View style={styles.fileIconBox}>
                <Ionicons name="cube" size={32} color="#22B8B2" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fileNameText} numberOfLines={1}>
                  {formData.design_file.split("/").pop() || "3D Model.glb"}
                </Text>
                <TouchableOpacity
                  style={styles.changeBtn}
                  onPress={handlePickDesignFile}
                >
                  <Text style={styles.changeBtnText}>Change File</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.uploadBox}
              onPress={handlePickDesignFile}
              disabled={uploadingDesignFile}
            >
              {uploadingDesignFile ? (
                <ActivityIndicator color="#22B8B2" />
              ) : (
                <>
                  <Ionicons name="cube-outline" size={32} color="#22B8B2" />
                  <Text style={styles.uploadBoxText}>
                    Upload 3D Model (.glb)
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Project Title */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Project Information</Text>
          <Text style={styles.label}>Project Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Modern Tropical Villa"
            value={formData.project_title}
            onChangeText={(v: string) => updateField("project_title", v)}
          />
        </View>

        {/* Design Specifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Design Specifications</Text>
          <Text style={styles.label}>House Type *</Text>
          <CustomDropdown
            label=""
            options={houseTypeOptions}
            selectedValue={getDisplayLabel(
              formData.house_type,
              houseTypeOptions,
            )}
            onSelect={(val: string) =>
              updateField("house_type", val.toLowerCase().replace(" ", "_"))
            }
          />
          <Text style={styles.label}>Design Style *</Text>
          <CustomDropdown
            label=""
            options={designStyleOptions}
            selectedValue={getDisplayLabel(
              formData.design_style,
              designStyleOptions,
            )}
            onSelect={(val: string) =>
              updateField("design_style", val.toLowerCase().replace(" ", "_"))
            }
          />
          <View style={styles.smallFieldsRow}>
            <View style={styles.smallField}>
              <Text style={styles.label}>No. of Storeys</Text>
              <TextInput
                style={styles.input}
                value={formData.num_storeys}
                onChangeText={(v: string) => updateField("num_storeys", v)}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.smallField}>
              <Text style={styles.label}>No. of Rooms</Text>
              <TextInput
                style={styles.input}
                value={formData.num_rooms}
                onChangeText={(v: string) => updateField("num_rooms", v)}
                keyboardType="number-pad"
              />
            </View>
          </View>
          <Text style={styles.label}>Floor Area (sqm) *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 120"
            value={formData.floor_area}
            onChangeText={(v: string) => updateField("floor_area", v)}
            keyboardType="number-pad"
          />
        </View>

        {/* Design Price */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Design Price (₱)</Text>
          <Text style={styles.helperText}>
            Set the minimum and maximum price clients can offer to purchase this
            pre-made design.
          </Text>
          <View style={styles.rangeRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Min ₱"
              value={formData.price_min}
              onChangeText={(v: string) => updateField("price_min", v)}
              keyboardType="number-pad"
            />
            <Text style={styles.rangeSep}>to</Text>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Max ₱"
              value={formData.price_max}
              onChangeText={(v: string) => updateField("price_max", v)}
              keyboardType="number-pad"
            />
          </View>
        </View>

        {/* Estimated Construction Budget */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Estimated Construction Budget (Optional)
          </Text>
          <View style={styles.rangeRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Min ₱"
              value={formData.budget_min}
              onChangeText={(v: string) => updateField("budget_min", v)}
              keyboardType="number-pad"
            />
            <Text style={styles.rangeSep}>to</Text>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Max ₱"
              value={formData.budget_max}
              onChangeText={(v: string) => updateField("budget_max", v)}
              keyboardType="number-pad"
            />
          </View>
        </View>

        {/* Lot Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lot Information</Text>
          <Text style={styles.label}>Lot Area Range (sqm) *</Text>
          <View style={styles.rangeRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Min"
              value={formData.lot_area_min}
              onChangeText={(v: string) => updateField("lot_area_min", v)}
              keyboardType="number-pad"
            />
            <Text style={styles.rangeSep}>to</Text>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Max"
              value={formData.lot_area_max}
              onChangeText={(v: string) => updateField("lot_area_max", v)}
              keyboardType="number-pad"
            />
          </View>
          <Text style={styles.label}>Lot Classification</Text>
          <CustomDropdown
            label=""
            options={lotClassificationOptions}
            selectedValue={getDisplayLabel(
              formData.lot_classification,
              lotClassificationOptions,
            )}
            onSelect={(val: string) =>
              updateField(
                "lot_classification",
                val.toLowerCase().replace(/[-\s]/g, "_"),
              )
            }
          />
          <Text style={styles.label}>Terrain Type</Text>
          <View style={styles.terrainOptions}>
            {terrainOptions.map((terrain) => (
              <TouchableOpacity
                key={terrain.value}
                style={[
                  styles.terrainChip,
                  formData.terrain_types.includes(terrain.value) &&
                    styles.terrainChipActive,
                ]}
                onPress={() => toggleTerrain(terrain.value)}
              >
                <Text
                  style={[
                    styles.terrainChipText,
                    formData.terrain_types.includes(terrain.value) &&
                      styles.terrainChipTextActive,
                  ]}
                >
                  {terrain.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>Zoning Type</Text>
          <CustomDropdown
            label=""
            options={zoningTypeOptions}
            selectedValue={getDisplayLabel(
              formData.zoning_type,
              zoningTypeOptions,
            )}
            onSelect={(val: string) =>
              updateField("zoning_type", val.toLowerCase().replace("-", "_"))
            }
          />
        </View>

        {/* Active Toggle */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => updateField("is_active", !formData.is_active)}
          >
            <View style={styles.toggleTextContainer}>
              <Text style={styles.toggleLabel}>Publish Immediately</Text>
              <Text style={styles.toggleDescription}>
                {formData.is_active
                  ? "Design will be visible to clients"
                  : "Design is hidden from clients"}
              </Text>
            </View>
            <View
              style={[
                styles.toggleSwitch,
                formData.is_active && styles.toggleSwitchActive,
              ]}
            >
              <View
                style={[
                  styles.toggleKnob,
                  formData.is_active && styles.toggleKnobActive,
                ]}
              />
            </View>
          </TouchableOpacity>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.submitBar}>
        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitBtnText}>
              {isEditing ? "Save Changes" : "Publish Design"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  pageHeader: {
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
  pageTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  scrollView: { flex: 1 },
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
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    textTransform: "uppercase",
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
    marginTop: 10,
  },
  helperText: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 12,
    lineHeight: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    backgroundColor: "#F9FAFB",
  },

  coverImagesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  coverImageItem: {
    position: "relative",
    width: 100,
    height: 100,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#F3F4F6",
  },
  coverImagePreview: {
    width: "100%",
    height: "100%",
  },
  removeImageButton: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 12,
  },
  addImageButton: {
    width: 100,
    height: 100,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#22B8B2",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F0FDFA",
  },
  addImageText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginTop: 4,
  },

  filePreviewRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  fileIconBox: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#F0FDFA",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#22B8B2",
  },
  fileNameText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 8,
  },
  changeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#22B8B2",
  },
  changeBtnText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
  },
  uploadBox: {
    borderWidth: 2,
    borderColor: "#22B8B2",
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F0FDFA",
  },
  uploadBoxText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginTop: 8,
  },
  rangeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rangeSep: { fontSize: 14, fontFamily: "Inter-Regular", color: "#6B7280" },
  smallFieldsRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  smallField: { flex: 1 },
  terrainOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  terrainChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  terrainChipActive: { backgroundColor: "#22B8B2", borderColor: "#22B8B2" },
  terrainChipText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
  },
  terrainChipTextActive: { color: "#FFFFFF" },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleTextContainer: { flex: 1, marginRight: 16 },
  toggleLabel: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 4,
  },
  toggleDescription: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
  },
  toggleSwitch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  toggleSwitchActive: { backgroundColor: "#22B8B2" },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#FFFFFF",
  },
  toggleKnobActive: { alignSelf: "flex-end" },
  submitBar: {
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  submitBtn: {
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  btnDisabled: { opacity: 0.6 },
});
