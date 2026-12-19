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

const HOUSE_TYPES = ["Bungalow", "Duplex", "Studio", "Cabin"];

const HOUSE_STYLES = [
  "Modern",
  "Ranch",
  "Mid-Century Modern",
  "Cape Cod",
  "Tudor",
  "Mediterranean",
  "Contemporary",
  "Colonial",
  "Log Home",
];

const SPATIAL_REQUIREMENTS = [
  "Multi-Storey",
  "Sleeping Areas",
  "Bathroom/Toilet Areas",
  "Living & Dining Spaces",
  "Kitchen Areas",
  "Service/Utility Spaces",
  "Outdoor/Transition Spaces",
];

const DESIGN_PREFERENCES = [
  "Modern Minimalist",
  "Open Floor Plan",
  "Natural Lighting",
  "Functional Layout",
];

const INITIAL_FORM_DATA = {
  project_title: "",
  cover_images: [] as string[],
  design_file: "",
  house_type: "",
  house_style: "",
  floor_area: "",
  spatial_requirements: [] as string[],
  spatial_counts: {} as Record<string, string>,
  design_preferences: [] as string[],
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
  const scrollViewRef = useRef<ScrollView>(null);
  const prevIsEditing = useRef(isEditing);

  useEffect(() => {
    if (prevIsEditing.current === true && isEditing === false) {
      setFormData(INITIAL_FORM_DATA);
    }
    prevIsEditing.current = isEditing;
  }, [isEditing]);

  useEffect(() => {
    if (!initialLoading) {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: false });
      }, 50);
    }
  }, [initialLoading]);

  const getDisplayLabel = (value: string, options: string[]): string => {
    if (!value) return "";
    const found = options.find(
      (opt) =>
        opt.toLowerCase().replace(/[-\s]/g, "_") ===
        value.toLowerCase().replace(/[-\s]/g, "_"),
    );
    return found || "";
  };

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
            house_style: data.house_style || data.design_style || "",
            floor_area: data.floor_area?.toString() || "",
            spatial_requirements: Array.isArray(data.spatial_requirements)
              ? data.spatial_requirements
              : typeof data.spatial_requirements === "string"
                ? JSON.parse(data.spatial_requirements)
                : [],
            spatial_counts:
              typeof data.spatial_counts === "string"
                ? JSON.parse(data.spatial_counts)
                : data.spatial_counts || {},
            design_preferences: Array.isArray(data.design_preferences)
              ? data.design_preferences
              : typeof data.design_preferences === "string"
                ? JSON.parse(data.design_preferences)
                : [],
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

  // 🔧 UPDATED: Start from 2 for Multi-Storey, 1 for others
  const toggleSpatialRequirement = (item: string) => {
    setFormData((prev) => {
      const current = prev.spatial_requirements || [];
      if (current.includes(item)) {
        const newReqs = current.filter((i) => i !== item);
        const newCounts = { ...prev.spatial_counts };
        delete newCounts[item];
        return {
          ...prev,
          spatial_requirements: newReqs,
          spatial_counts: newCounts,
        };
      } else {
        const initialValue = item === "Multi-Storey" ? "2" : "1";
        return {
          ...prev,
          spatial_requirements: [...current, item],
          spatial_counts: {
            ...(prev.spatial_counts || {}),
            [item]: initialValue,
          },
        };
      }
    });
  };

  // 🔧 NEW: Function to handle stepper + and - buttons
  const updateSpatialCount = (option: string, increment: boolean) => {
    setFormData((prev) => {
      const currentCounts = prev.spatial_counts || {};
      let currentVal = parseInt(currentCounts[option] || "1", 10);
      if (isNaN(currentVal)) currentVal = option === "Multi-Storey" ? 2 : 1;

      let newVal = increment ? currentVal + 1 : currentVal - 1;

      const minVal = option === "Multi-Storey" ? 2 : 1;
      if (newVal < minVal) newVal = minVal;

      return {
        ...prev,
        spatial_counts: {
          ...currentCounts,
          [option]: newVal.toString(),
        },
      };
    });
  };

  const toggleArrayItem = (field: "design_preferences", item: string) => {
    setFormData((prev) => {
      const current = prev[field];
      if (current.includes(item)) {
        return { ...prev, [field]: current.filter((i) => i !== item) };
      } else {
        return { ...prev, [field]: [...current, item] };
      }
    });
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
    if (!formData.house_type || !formData.house_style) {
      Alert.alert("Error", "Please select house type and house style.");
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
    if (formData.cover_images.length === 0) {
      Alert.alert("Error", "Please upload at least one cover image.");
      return false;
    }
    if (!formData.design_file) {
      Alert.alert("Error", "Please upload a 3D design file (.glb).");
      return false;
    }

    // 🔧 UPDATED: Validate that counts meet minimums (2 for Multi-Storey, 1 for others)
    const missingCounts = (formData.spatial_requirements || []).filter(
      (req) => {
        const val = formData.spatial_counts?.[req];
        return !val || parseInt(val, 10) < (req === "Multi-Storey" ? 2 : 1);
      },
    );
    if (missingCounts.length > 0) {
      Alert.alert(
        "Error",
        `Please ensure the quantity is valid (Min 2 for Multi-Storey, Min 1 for others) for: ${missingCounts.join(", ")}`,
      );
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setLoading(true);
    try {
      const payload = new FormData();

      payload.append("project_title", formData.project_title);

      if (formData.cover_images.length > 0) {
        payload.append("cover_images", JSON.stringify(formData.cover_images));
      }
      if (formData.design_file) {
        payload.append("design_file", formData.design_file);
      }

      payload.append(
        "house_type",
        formData.house_type.toLowerCase().replace(/[-\s]/g, "_"),
      );
      payload.append(
        "house_style",
        formData.house_style.toLowerCase().replace(/[-\s]/g, "_"),
      );
      payload.append("floor_area", formData.floor_area);
      payload.append("lot_area_min", formData.lot_area_min);
      payload.append("lot_area_max", formData.lot_area_max);

      if (formData.spatial_requirements.length > 0) {
        payload.append(
          "spatial_requirements",
          JSON.stringify(formData.spatial_requirements),
        );
      }

      payload.append("spatial_counts", JSON.stringify(formData.spatial_counts));

      if (formData.design_preferences.length > 0) {
        payload.append(
          "design_preferences",
          JSON.stringify(formData.design_preferences),
        );
      }

      if (formData.budget_min)
        payload.append("budget_min", formData.budget_min);
      if (formData.budget_max)
        payload.append("budget_max", formData.budget_max);
      if (formData.price_min) payload.append("price_min", formData.price_min);
      if (formData.price_max) payload.append("price_max", formData.price_max);

      if (formData.lot_classification) {
        payload.append(
          "lot_classification",
          formData.lot_classification.toLowerCase().replace(/[-\s]/g, "_"),
        );
      }
      if (formData.terrain_types.length > 0) {
        payload.append("terrain_types", JSON.stringify(formData.terrain_types));
      }
      if (formData.zoning_type) {
        payload.append(
          "zoning_type",
          formData.zoning_type.toLowerCase().replace("-", "_"),
        );
      }

      payload.append("is_active", formData.is_active.toString());

      if (isEditing) {
        await api.patch(`projects/designer/designs/${designId}/`, payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        Alert.alert("Success", "Design updated successfully!");
      } else {
        await api.post("projects/designer/designs/", payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        Alert.alert("Success", "Design published successfully!");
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

  const renderCheckboxGroup = (
    label: string,
    options: string[],
    selected: string[],
    field: "design_preferences",
  ) => (
    <View style={styles.checkboxGroupContainer}>
      <Text style={styles.label}>{label}</Text>
      {options.map((option) => (
        <TouchableOpacity
          key={option}
          style={styles.checkboxItem}
          onPress={() => toggleArrayItem(field, option)}
        >
          <View
            style={[
              styles.checkbox,
              selected.includes(option) && styles.checkboxChecked,
            ]}
          >
            {selected.includes(option) && (
              <Ionicons name="checkmark" size={14} color="#FFF" />
            )}
          </View>
          <Text style={styles.checkboxLabel}>{option}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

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

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Design Specifications</Text>

          <Text style={styles.label}>House Type *</Text>
          <CustomDropdown
            label=""
            options={HOUSE_TYPES}
            selectedValue={formData.house_type}
            onSelect={(val: string) => {
              updateField("house_type", val);
              if (val === "Bungalow") {
                setFormData((prev) => {
                  const newReqs = (prev.spatial_requirements || []).filter(
                    (r) => r !== "Multi-Storey",
                  );
                  const newCounts = { ...prev.spatial_counts };
                  delete newCounts["Multi-Storey"];
                  return {
                    ...prev,
                    spatial_requirements: newReqs,
                    spatial_counts: newCounts,
                  };
                });
              }
            }}
          />

          <Text style={styles.label}>House Style *</Text>
          <CustomDropdown
            label=""
            options={HOUSE_STYLES}
            selectedValue={formData.house_style}
            onSelect={(val: string) => updateField("house_style", val)}
          />

          <Text style={styles.label}>Floor Area (sqm) *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 120"
            value={formData.floor_area}
            onChangeText={(v: string) => updateField("floor_area", v)}
            keyboardType="number-pad"
          />

          <Text style={styles.label}>Spatial Requirements</Text>
          {(() => {
            const availableSpatialReqs =
              formData.house_type === "Bungalow"
                ? SPATIAL_REQUIREMENTS.filter((req) => req !== "Multi-Storey")
                : SPATIAL_REQUIREMENTS;

            return availableSpatialReqs.map((option) => {
              const isChecked = (formData.spatial_requirements || []).includes(
                option,
              );
              return (
                <View key={option} style={styles.spatialRequirementItem}>
                  <TouchableOpacity
                    style={styles.checkboxItem}
                    onPress={() => toggleSpatialRequirement(option)}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        isChecked && styles.checkboxChecked,
                      ]}
                    >
                      {isChecked && (
                        <Ionicons name="checkmark" size={14} color="#FFF" />
                      )}
                    </View>
                    <Text style={styles.checkboxLabel}>{option}</Text>
                  </TouchableOpacity>

                  {/* 🔧 NEW: Stepper Input Format */}
                  {isChecked && (
                    <View style={styles.stepperContainer}>
                      <TouchableOpacity
                        style={styles.stepperButton}
                        onPress={() => updateSpatialCount(option, false)}
                      >
                        <Ionicons name="remove" size={16} color="#1F3A5F" />
                      </TouchableOpacity>
                      <TextInput
                        style={styles.stepperInput}
                        value={formData.spatial_counts[option] || ""}
                        onChangeText={(val) => {
                          let numericVal = val.replace(/[^0-9]/g, "");
                          if (numericVal !== "") {
                            const num = parseInt(numericVal, 10);
                            const minVal = option === "Multi-Storey" ? 2 : 1;
                            if (num < minVal) numericVal = minVal.toString();
                          }
                          setFormData((prev) => ({
                            ...prev,
                            spatial_counts: {
                              ...(prev.spatial_counts || {}),
                              [option]: numericVal,
                            },
                          }));
                        }}
                        keyboardType="number-pad"
                      />
                      <TouchableOpacity
                        style={styles.stepperButton}
                        onPress={() => updateSpatialCount(option, true)}
                      >
                        <Ionicons name="add" size={16} color="#1F3A5F" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            });
          })()}

          {renderCheckboxGroup(
            "Design Preferences",
            DESIGN_PREFERENCES,
            formData.design_preferences || [],
            "design_preferences",
          )}
        </View>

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
  checkboxGroupContainer: {
    marginTop: 16,
    marginBottom: 8,
  },
  checkboxItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: "#1F3A5F",
    borderRadius: 4,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: "#22B8B2",
    borderColor: "#22B8B2",
  },
  checkboxLabel: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    flex: 1,
  },

  spatialRequirementItem: {
    marginBottom: 12,
  },

  // 🔧 NEW: Stepper Styles
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginLeft: 30,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    width: 120,
    alignSelf: "flex-start",
  },
  stepperButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  stepperInput: {
    flex: 1,
    height: 36,
    textAlign: "center",
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
  },
});
