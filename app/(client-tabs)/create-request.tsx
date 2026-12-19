import React, { useState, useRef, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import OutlinedInput from "../../components/auth/OutlinedInput";
import CustomDropdown from "../../components/auth/CustomDropdown";
import DatePickerInput from "../../components/auth/DatePickerInput";
import LocationPicker from "../../components/LocationPicker";
import api from "../../utils/api";
import { useAuthStore } from "../../store/authStore";
import { formatBudget } from "../../utils/formatters";
import philippineAddresses from "../../data/philippine_addresses.json";

const STEPS = ["House Details", "Lot Information", "Budget & Notes", "Review"];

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

const TERRAIN_TYPES = ["Flat", "Sloping", "Irregular Shape"];
const LOT_CLASSIFICATIONS = ["Interior Lot", "Corner Lot", "Cul-de-sac"];
const ZONING_TYPES = [
  "Residential",
  "Commercial",
  "Agricultural",
  "Industrial",
  "Mixed-Use",
];

interface FormDataState {
  project_title: string;
  cover_images: string[];
  house_type: string;
  house_style: string;
  floor_area: string;
  spatial_requirements: string[];
  spatial_counts: Record<string, string>;
  design_preferences: string[];
  lot_area: string;
  lot_images: string[];
  street_address: string;
  region: string;
  province: string;
  city: string;
  barangay: string;
  lot_classification: string;
  terrain_type: string;
  zoning_type: string;
  has_hoa_rules: boolean;
  hoa_rules_details: string;
  latitude: string;
  longitude: string;
  preferred_preferences: string;
  additional_notes: string;
  budget_min: string;
  budget_max: string;
  target_completion_date: string;
}

const INITIAL_FORM_DATA: FormDataState = {
  project_title: "",
  cover_images: [],
  house_type: "",
  house_style: "",
  floor_area: "",
  spatial_requirements: [],
  spatial_counts: {},
  design_preferences: [],
  lot_area: "",
  lot_images: [],
  street_address: "",
  region: "",
  province: "",
  city: "",
  barangay: "",
  lot_classification: "",
  terrain_type: "",
  zoning_type: "",
  has_hoa_rules: false,
  hoa_rules_details: "",
  latitude: "",
  longitude: "",
  preferred_preferences: "",
  additional_notes: "",
  budget_min: "",
  budget_max: "",
  target_completion_date: "",
};

export default function CreateRequestScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuthStore();
  const isFromPurchase = params.fromPurchase === "true";
  const purchaseId = params.purchaseId as string;

  const scrollViewRef = useRef<ScrollView>(null);

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const getTerrainDisplayName = (rawValue: string): string => {
    const mapping: Record<string, string> = {
      flat: "Flat",
      sloping: "Sloping",
      irregular_shape: "Irregular Shape",
    };
    return mapping[rawValue] || rawValue;
  };

  const getInitialData = (): FormDataState => {
    if (isFromPurchase) {
      const coverImgParam = params.coverImage;
      const initialCovers = coverImgParam
        ? Array.isArray(coverImgParam)
          ? coverImgParam
          : [coverImgParam as string]
        : [];

      return {
        project_title: params.designTitle
          ? `Customization: ${params.designTitle}`
          : "",
        cover_images: initialCovers,
        house_type: (params.houseType as string) || "",
        house_style: (params.designStyle as string) || "",
        floor_area: (params.floorArea as string) || "",
        spatial_requirements: [],
        spatial_counts: {},
        design_preferences: [],
        lot_area: "",
        lot_images: [],
        street_address: "",
        region: "",
        province: "",
        city: "",
        barangay: "",
        lot_classification: (params.lotClassification as string) || "",
        terrain_type: params.terrainType
          ? getTerrainDisplayName(params.terrainType as string)
          : "",
        zoning_type: (params.zoningType as string) || "",
        has_hoa_rules: false,
        hoa_rules_details: "",
        latitude: "",
        longitude: "",
        preferred_preferences: "Based on pre-made design, open to revisions",
        additional_notes: "",
        budget_min: (params.budgetMin as string) || "",
        budget_max: (params.budgetMax as string) || "",
        target_completion_date: "",
      };
    }
    return INITIAL_FORM_DATA;
  };

  const [formData, setFormData] = useState<FormDataState>(getInitialData);

  const addresses = philippineAddresses as any;

  const regions = useMemo(
    () =>
      Object.keys(addresses).map((regionCode: string) => ({
        code: regionCode,
        name: addresses[regionCode].region_name || regionCode,
      })),
    [],
  );

  const provinces = useMemo(
    () =>
      formData.region
        ? Object.keys(addresses[formData.region]?.province_list || {})
        : [],
    [formData.region],
  );

  const cities = useMemo(
    () =>
      formData.province && formData.region
        ? Object.keys(
            addresses[formData.region]?.province_list[formData.province]
              ?.municipality_list || {},
          )
        : [],
    [formData.region, formData.province],
  );

  const barangays = useMemo(
    () =>
      formData.city && formData.province && formData.region
        ? addresses[formData.region]?.province_list[formData.province]
            ?.municipality_list[formData.city]?.barangay_list || []
        : [],
    [formData.region, formData.province, formData.city],
  );

  useFocusEffect(
    React.useCallback(() => {
      if (!isFromPurchase) {
        setFormData(INITIAL_FORM_DATA);
      }
      setStep(0);
      scrollViewRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    }, [isFromPurchase]),
  );

  const updateField = (field: keyof FormDataState, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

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
        // 🔧 NEW: Start from 2 for Multi-Storey, 1 for others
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

  const handleCoverImagesPick = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "Camera roll permission is required!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets.map((asset) => asset.uri);
      updateField("cover_images", [
        ...(formData.cover_images || []),
        ...newImages,
      ]);
    }
  };

  const removeCoverImage = (index: number) => {
    const updatedImages = (formData.cover_images || []).filter(
      (_, i) => i !== index,
    );
    updateField("cover_images", updatedImages);
  };

  const handleMultipleImagesPick = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "Camera roll permission is required!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets.map((asset) => asset.uri);
      updateField("lot_images", [...(formData.lot_images || []), ...newImages]);
    }
  };

  const removeLotImage = (index: number) => {
    const updatedImages = (formData.lot_images || []).filter(
      (_, i) => i !== index,
    );
    updateField("lot_images", updatedImages);
  };

  const validateStep = () => {
    switch (step) {
      case 0:
        if (
          !formData.project_title ||
          !formData.house_type ||
          !formData.house_style ||
          !formData.floor_area
        ) {
          Alert.alert("Error", "Please fill in all required fields");
          return false;
        }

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
        break;
      case 1:
        if (
          !formData.lot_area ||
          !formData.street_address ||
          !formData.region ||
          !formData.province ||
          !formData.city ||
          !formData.barangay
        ) {
          Alert.alert("Error", "Please fill in all required fields");
          return false;
        }
        break;
      case 2:
        if (
          formData.budget_min &&
          formData.budget_max &&
          Number(formData.budget_min) > Number(formData.budget_max)
        ) {
          Alert.alert("Error", "Minimum budget cannot exceed maximum budget");
          return false;
        }
        break;
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep()) {
      setStep(step + 1);
      scrollViewRef.current?.scrollTo({ x: 0, y: 0, animated: true });
    }
  };

  const prevStep = () => {
    if (step > 0) {
      setStep(step - 1);
      scrollViewRef.current?.scrollTo({ x: 0, y: 0, animated: true });
    }
  };

  const uploadImageToCloudinary = async (
    imageUri: string,
    folder: string,
  ): Promise<string | null> => {
    try {
      const formDataUpload = new FormData();
      formDataUpload.append("document", {
        uri: imageUri,
        type: "image/jpeg",
        name: imageUri.split("/").pop() || "image.jpg",
      } as any);
      formDataUpload.append("document_type", folder);

      const response = await api.post(
        "projects/upload-project-image/",
        formDataUpload,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      return response.data.url;
    } catch (error) {
      console.error("Cloudinary upload error:", error);
      return null;
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setUploadingImages(true);

    try {
      const coverImagesArray = formData.cover_images || [];
      const uploadedCoverImages: string[] = [];

      for (const imageUri of coverImagesArray) {
        if (imageUri && !imageUri.startsWith("http")) {
          const uploadedUrl = await uploadImageToCloudinary(
            imageUri,
            "project_cover_image",
          );
          if (uploadedUrl) {
            uploadedCoverImages.push(uploadedUrl);
          } else {
            Alert.alert("Error", "Failed to upload cover image");
            setUploadingImages(false);
            return;
          }
        } else if (imageUri) {
          uploadedCoverImages.push(imageUri);
        }
      }

      const payload = new FormData();

      payload.append("project_title", formData.project_title);
      payload.append(
        "house_type",
        formData.house_type
          .toLowerCase()
          .replace(/[^a-z]/g, "_")
          .replace(/_+/g, "_"),
      );
      payload.append(
        "house_style",
        formData.house_style
          .toLowerCase()
          .replace(/[^a-z]/g, "_")
          .replace(/_+/g, "_"),
      );

      const numStoreys = formData.spatial_counts["Multi-Storey"] || "1";
      let totalRooms = 0;
      Object.entries(formData.spatial_counts || {}).forEach(([key, val]) => {
        if (key !== "Multi-Storey") {
          totalRooms += parseInt(val, 10) || 0;
        }
      });
      const numRooms = totalRooms > 0 ? totalRooms.toString() : "1";

      payload.append("num_storeys", numStoreys);
      payload.append("num_rooms", numRooms);

      payload.append("floor_area", formData.floor_area);
      payload.append("lot_area", formData.lot_area);

      const formattedSpatialReqs = (formData.spatial_requirements || []).map(
        (req) => {
          const count = formData.spatial_counts[req];
          return count ? `${req}: ${count}` : req;
        },
      );

      if (formattedSpatialReqs.length > 0) {
        payload.append(
          "spatial_requirements",
          JSON.stringify(formattedSpatialReqs),
        );
      }

      payload.append("spatial_counts", JSON.stringify(formData.spatial_counts));

      if ((formData.design_preferences || []).length > 0) {
        payload.append(
          "design_preferences",
          JSON.stringify(formData.design_preferences),
        );
      }

      const fullAddress = [
        formData.street_address,
        formData.barangay,
        formData.city,
        formData.province,
        formData.region,
      ]
        .filter((part) => part && part.trim() !== "")
        .join(", ");

      payload.append("location_address", fullAddress);

      if (formData.lot_classification)
        payload.append("lot_classification", formData.lot_classification);
      if (formData.terrain_type) {
        payload.append(
          "terrain_type",
          formData.terrain_type
            .toLowerCase()
            .replace(/[^a-z]/g, "_")
            .replace(/_+/g, "_"),
        );
      }
      if (formData.zoning_type)
        payload.append("zoning_type", formData.zoning_type);
      if (formData.preferred_preferences)
        payload.append("preferred_preferences", formData.preferred_preferences);
      if (formData.additional_notes)
        payload.append("additional_notes", formData.additional_notes);
      if (formData.budget_min)
        payload.append("budget_min", formData.budget_min);
      if (formData.budget_max)
        payload.append("budget_max", formData.budget_max);
      if (formData.target_completion_date)
        payload.append(
          "target_completion_date",
          formData.target_completion_date,
        );

      if (formData.latitude)
        payload.append("latitude", parseFloat(formData.latitude).toFixed(6));
      if (formData.longitude)
        payload.append("longitude", parseFloat(formData.longitude).toFixed(6));

      payload.append("has_hoa_rules", formData.has_hoa_rules.toString());
      if (formData.hoa_rules_details)
        payload.append("hoa_rules_details", formData.hoa_rules_details);

      if (uploadedCoverImages.length > 0) {
        payload.append("cover_images", JSON.stringify(uploadedCoverImages));
      }

      const lotImagesArray = formData.lot_images || [];
      for (let i = 0; i < lotImagesArray.length; i++) {
        payload.append("lot_images", {
          uri: lotImagesArray[i],
          type: "image/jpeg",
          name: `lot_image_${i}.jpg`,
        } as any);
      }

      const endpoint = isFromPurchase
        ? `projects/client/purchases/${purchaseId}/create-project/`
        : "projects/client/requests/create/";

      await api.post(endpoint, payload, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      Alert.alert(
        "Success",
        isFromPurchase
          ? "Project created from design! The designer has been notified."
          : "Your design request has been submitted!",
        [
          {
            text: "OK",
            onPress: () => router.replace("/(client-tabs)/projects"),
          },
        ],
      );
    } catch (error: any) {
      console.error("Submit error:", error.response?.data);
      Alert.alert("Error", "Failed to submit request. Please try again.");
    } finally {
      setSubmitting(false);
      setUploadingImages(false);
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
              (selected || []).includes(option) && styles.checkboxChecked,
            ]}
          >
            {(selected || []).includes(option) && (
              <Ionicons name="checkmark" size={14} color="#FFF" />
            )}
          </View>
          <Text style={styles.checkboxLabel}>{option}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderHouseDetails = () => {
    const availableSpatialReqs =
      formData.house_type === "Bungalow"
        ? SPATIAL_REQUIREMENTS.filter((req) => req !== "Multi-Storey")
        : SPATIAL_REQUIREMENTS;

    const currentCoverImages = formData.cover_images || [];

    return (
      <View>
        <Text style={styles.stepTitle}>Cover & Reference Images</Text>
        <Text style={styles.helperText}>
          These images will serve as both the cover and reference images for
          your design inspiration.
        </Text>
        <TouchableOpacity
          style={styles.imageUploadBtn}
          onPress={handleCoverImagesPick}
        >
          <Ionicons name="images-outline" size={32} color="#6B7280" />
          <Text style={styles.uploadText}>Add Cover & Reference Images</Text>
        </TouchableOpacity>

        {currentCoverImages.length > 0 && (
          <View style={styles.imageGrid}>
            {currentCoverImages.map((image, index) => (
              <View key={index} style={styles.imageContainer}>
                <Image source={{ uri: image }} style={styles.gridImage} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeCoverImage(index)}
                >
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.stepTitle}>House Details</Text>
        <Text style={styles.stepDescription}>
          Tell us about the house you want to design
        </Text>

        <OutlinedInput
          label="Project Title *"
          value={formData.project_title}
          onChangeText={(v) => updateField("project_title", v)}
          placeholder="e.g., Dream Family Home"
        />

        <CustomDropdown
          label="House Type *"
          options={HOUSE_TYPES}
          selectedValue={formData.house_type}
          onSelect={(val) => {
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

        <CustomDropdown
          label="House Style *"
          options={HOUSE_STYLES}
          selectedValue={formData.house_style}
          onSelect={(val) => updateField("house_style", val)}
        />

        <OutlinedInput
          label="Floor Area (sqm) *"
          value={formData.floor_area}
          onChangeText={(v) => updateField("floor_area", v)}
          keyboardType="decimal-pad"
          placeholder="e.g., 120"
        />

        <Text style={styles.label}>Spatial Requirements</Text>
        {availableSpatialReqs.map((option) => {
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
                  style={[styles.checkbox, isChecked && styles.checkboxChecked]}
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
        })}

        {renderCheckboxGroup(
          "Design Preferences",
          DESIGN_PREFERENCES,
          formData.design_preferences || [],
          "design_preferences",
        )}
      </View>
    );
  };

  const renderLotInformation = () => (
    <View>
      <Text style={styles.stepTitle}>Lot Information</Text>
      <Text style={styles.stepDescription}>
        Details about the land where the house will be built
      </Text>

      <OutlinedInput
        label="Lot Area (sqm) *"
        value={formData.lot_area}
        onChangeText={(v) => updateField("lot_area", v)}
        keyboardType="decimal-pad"
        placeholder="e.g., 150"
      />

      <Text style={styles.label}>Lot Images (Multiple)</Text>
      <TouchableOpacity
        style={styles.imageUploadBtn}
        onPress={handleMultipleImagesPick}
      >
        <Ionicons name="images-outline" size={32} color="#6B7280" />
        <Text style={styles.uploadText}>Add Lot Images</Text>
      </TouchableOpacity>

      {(formData.lot_images || []).length > 0 && (
        <View style={styles.imageGrid}>
          {(formData.lot_images || []).map((image, index) => (
            <View key={index} style={styles.imageContainer}>
              <Image source={{ uri: image }} style={styles.gridImage} />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => removeLotImage(index)}
              >
                <Ionicons name="close-circle" size={24} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.sectionLabel}>Address Information</Text>

      <OutlinedInput
        label="Street Address *"
        value={formData.street_address}
        onChangeText={(v) => updateField("street_address", v)}
        placeholder="e.g., 123 Main Street, Block 5 Lot 10"
      />

      <CustomDropdown
        label="Region *"
        options={regions.map((r: any) => r.name)}
        selectedValue={
          regions.find((r: any) => r.code === formData.region)?.name || ""
        }
        onSelect={(val: string) => {
          const selectedRegion = regions.find((r: any) => r.name === val);
          if (selectedRegion) {
            updateField("region", selectedRegion.code);
            updateField("province", "");
            updateField("city", "");
            updateField("barangay", "");
          }
        }}
      />

      <CustomDropdown
        label="Province *"
        options={provinces}
        selectedValue={formData.province}
        onSelect={(val: string) => {
          updateField("province", val);
          updateField("city", "");
          updateField("barangay", "");
        }}
      />

      <CustomDropdown
        label="City / Municipality *"
        options={cities}
        selectedValue={formData.city}
        onSelect={(val: string) => {
          updateField("city", val);
          updateField("barangay", "");
        }}
      />

      <CustomDropdown
        label="Barangay *"
        options={barangays}
        selectedValue={formData.barangay}
        onSelect={(val: string) => updateField("barangay", val)}
      />

      <LocationPicker
        label="Pin Location on Map"
        latitude={formData.latitude ? parseFloat(formData.latitude) : undefined}
        longitude={
          formData.longitude ? parseFloat(formData.longitude) : undefined
        }
        region={formData.region}
        province={formData.province}
        city={formData.city}
        barangay={formData.barangay}
        streetAddress={formData.street_address}
        onLocationChange={(lat, lng) => {
          updateField("latitude", lat.toString());
          updateField("longitude", lng.toString());
        }}
      />

      <Text style={styles.sectionLabel}>Lot Details</Text>

      <CustomDropdown
        label="Lot Classification"
        options={LOT_CLASSIFICATIONS}
        selectedValue={formData.lot_classification}
        onSelect={(val) => updateField("lot_classification", val)}
      />

      <CustomDropdown
        label="Terrain Type"
        options={TERRAIN_TYPES}
        selectedValue={formData.terrain_type}
        onSelect={(val) => updateField("terrain_type", val)}
      />

      <CustomDropdown
        label="Zoning Type"
        options={ZONING_TYPES}
        selectedValue={formData.zoning_type}
        onSelect={(val) => updateField("zoning_type", val)}
      />

      <TouchableOpacity
        style={styles.checkboxContainer}
        onPress={() => updateField("has_hoa_rules", !formData.has_hoa_rules)}
      >
        <View
          style={[
            styles.checkbox,
            formData.has_hoa_rules && styles.checkboxChecked,
          ]}
        >
          {formData.has_hoa_rules && (
            <Ionicons name="checkmark" size={14} color="#FFF" />
          )}
        </View>
        <Text style={styles.checkboxLabel}>
          This property has Homeowners Association (HOA) rules
        </Text>
      </TouchableOpacity>

      {formData.has_hoa_rules && (
        <View style={styles.textAreaContainer}>
          <Text style={styles.label}>HOA Rules Details</Text>
          <TextInput
            style={styles.textArea}
            value={formData.hoa_rules_details}
            onChangeText={(v) => updateField("hoa_rules_details", v)}
            multiline
            numberOfLines={4}
            placeholder="Describe the HOA rules (e.g., max height, required carports, roof style...)"
            placeholderTextColor="#999"
          />
        </View>
      )}
    </View>
  );

  const renderPreferences = () => (
    <View>
      <Text style={styles.stepTitle}>Budget & Additional Notes</Text>
      <Text style={styles.stepDescription}>
        Help designers understand your budget and any extra details
      </Text>

      <Text style={styles.sectionLabel}>Budget Range (PHP)</Text>
      <View style={styles.row}>
        <View style={styles.halfInput}>
          <OutlinedInput
            label="Minimum"
            value={formData.budget_min}
            onChangeText={(v) => updateField("budget_min", v)}
            keyboardType="decimal-pad"
            placeholder="e.g., 2000000"
          />
        </View>
        <View style={styles.halfInput}>
          <OutlinedInput
            label="Maximum"
            value={formData.budget_max}
            onChangeText={(v) => updateField("budget_max", v)}
            keyboardType="decimal-pad"
            placeholder="e.g., 5000000"
          />
        </View>
      </View>

      <DatePickerInput
        label="Target Completion Date"
        value={formData.target_completion_date}
        onChange={(dateString) =>
          updateField("target_completion_date", dateString)
        }
        allowFuture={true}
      />

      <View style={styles.textAreaContainer}>
        <Text style={styles.label}>Preferred Features / Custom Requests</Text>
        <TextInput
          style={styles.textArea}
          value={formData.preferred_preferences}
          onChangeText={(v) => updateField("preferred_preferences", v)}
          multiline
          numberOfLines={4}
          placeholder="e.g., Specific materials, smart home features, accessibility needs..."
          placeholderTextColor="#999"
        />
      </View>

      <View style={styles.textAreaContainer}>
        <Text style={styles.label}>Additional Notes</Text>
        <TextInput
          style={styles.textArea}
          value={formData.additional_notes}
          onChangeText={(v) => updateField("additional_notes", v)}
          multiline
          numberOfLines={4}
          placeholder="Any other details you want designers to know..."
          placeholderTextColor="#999"
        />
      </View>
    </View>
  );

  const renderReview = () => {
    const fullAddress = [
      formData.street_address,
      formData.barangay,
      formData.city,
      formData.province,
      formData.region,
    ]
      .filter((part) => part && part.trim() !== "")
      .join(", ");

    const numStoreys = formData.spatial_counts["Multi-Storey"] || "1";
    let totalRooms = 0;
    Object.entries(formData.spatial_counts || {}).forEach(([key, val]) => {
      if (key !== "Multi-Storey") {
        totalRooms += parseInt(val, 10) || 0;
      }
    });
    const numRooms = totalRooms > 0 ? totalRooms.toString() : "1";
    const currentCoverImages = formData.cover_images || [];

    return (
      <View>
        <Text style={styles.stepTitle}>Review Your Request</Text>
        <Text style={styles.stepDescription}>
          Please review all details before submitting
        </Text>

        <View style={styles.reviewSection}>
          <Text style={styles.reviewSectionTitle}>House Details</Text>
          <ReviewRow label="Project Title" value={formData.project_title} />
          <ReviewRow label="House Type" value={formData.house_type} />
          <ReviewRow label="House Style" value={formData.house_style} />

          <ReviewRow label="Storeys" value={numStoreys} />
          <ReviewRow label="Rooms/Areas" value={numRooms} />

          <ReviewRow label="Floor Area" value={`${formData.floor_area} sqm`} />
          {(formData.spatial_requirements || []).length > 0 && (
            <ReviewRow
              label="Spatial Req."
              value={(formData.spatial_requirements || [])
                .map((req) => {
                  const count = formData.spatial_counts[req];
                  return count ? `${req} (${count})` : req;
                })
                .join(", ")}
            />
          )}
          {(formData.design_preferences || []).length > 0 && (
            <ReviewRow
              label="Preferences"
              value={(formData.design_preferences || []).join(", ")}
            />
          )}
          <ReviewRow
            label="Cover/Ref. Images"
            value={`${currentCoverImages.length} image(s)`}
          />
        </View>

        <View style={styles.reviewSection}>
          <Text style={styles.reviewSectionTitle}>Lot Information</Text>
          <ReviewRow label="Lot Area" value={`${formData.lot_area} sqm`} />
          <ReviewRow label="Address" value={fullAddress} />
          {formData.latitude && formData.longitude && (
            <ReviewRow
              label="Coordinates"
              value={`${parseFloat(formData.latitude).toFixed(6)}, ${parseFloat(formData.longitude).toFixed(6)}`}
            />
          )}
          <ReviewRow
            label="Lot Images"
            value={`${(formData.lot_images || []).length} image(s)`}
          />
          {formData.lot_classification && (
            <ReviewRow
              label="Classification"
              value={formData.lot_classification}
            />
          )}
          {formData.terrain_type && (
            <ReviewRow label="Terrain" value={formData.terrain_type} />
          )}
          {formData.zoning_type && (
            <ReviewRow label="Zoning" value={formData.zoning_type} />
          )}
        </View>

        <View style={styles.reviewSection}>
          <Text style={styles.reviewSectionTitle}>Budget & Notes</Text>
          {(formData.budget_min || formData.budget_max) && (
            <ReviewRow
              label="Budget Range"
              value={`₱${formatBudget(formData.budget_min)} - ₱${formatBudget(formData.budget_max)}`}
            />
          )}
          {formData.target_completion_date && (
            <ReviewRow
              label="Target Date"
              value={formData.target_completion_date}
            />
          )}
          {formData.preferred_preferences && (
            <ReviewRow
              label="Custom Requests"
              value={formData.preferred_preferences}
            />
          )}
        </View>

        {formData.additional_notes && (
          <View style={styles.reviewSection}>
            <Text style={styles.reviewSectionTitle}>Additional Notes</Text>
            <Text style={styles.reviewNotes}>{formData.additional_notes}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(client-tabs)/projects")}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isFromPurchase ? "Customize Purchased Design" : "New Design Request"}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.stepIndicatorContainer}>
        {STEPS.map((label, index) => (
          <View key={index} style={styles.stepItem}>
            <View
              style={[
                styles.stepCircle,
                index <= step && styles.stepCircleActive,
              ]}
            >
              <Text
                style={[
                  styles.stepNumber,
                  index <= step && styles.stepNumberActive,
                ]}
              >
                {index + 1}
              </Text>
            </View>
            <Text
              style={[
                styles.stepLabel,
                index === step && styles.stepLabelActive,
              ]}
              numberOfLines={1}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 0 && renderHouseDetails()}
        {step === 1 && renderLotInformation()}
        {step === 2 && renderPreferences()}
        {step === 3 && renderReview()}

        <View style={styles.buttonRow}>
          {step > 0 ? (
            <TouchableOpacity
              style={[styles.navButton, styles.prevButton]}
              onPress={prevStep}
              disabled={submitting}
            >
              <Text style={styles.prevButtonText}>Back</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ flex: 1 }} />
          )}

          {step < STEPS.length - 1 ? (
            <TouchableOpacity
              style={[styles.navButton, styles.nextButton]}
              onPress={nextStep}
            >
              <Text style={styles.nextButtonText}>Continue</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.navButton, styles.submitButton]}
              onPress={handleSubmit}
              disabled={submitting || uploadingImages}
            >
              {submitting || uploadingImages ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitButtonText}>Submit Request</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const ReviewRow = ({ label, value }: { label: string; value: string }) => (
  <View style={reviewStyles.row}>
    <Text style={reviewStyles.label}>{label}</Text>
    <Text style={reviewStyles.value} numberOfLines={3}>
      {value || "—"}
    </Text>
  </View>
);

const reviewStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    flex: 1,
  },
  value: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    flex: 1.5,
    textAlign: "right",
  },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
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
  stepIndicatorContainer: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  stepItem: { flex: 1, alignItems: "center" },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  stepCircleActive: { backgroundColor: "#22B8B2" },
  stepNumber: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
  },
  stepNumberActive: { color: "#FFFFFF" },
  stepLabel: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    textAlign: "center",
  },
  stepLabelActive: {
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  stepTitle: {
    fontSize: 22,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 6,
  },
  stepDescription: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 20,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  halfInput: { flex: 1, marginHorizontal: 5 },
  label: {
    fontSize: 14,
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
  sectionLabel: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginTop: 15,
    marginBottom: 10,
  },
  imageUploadBtn: {
    borderWidth: 1,
    borderColor: "#1F3A5F",
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8F9FB",
    marginBottom: 15,
    minHeight: 120,
  },
  uploadText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
    marginTop: 8,
  },
  uploadedImage: {
    width: "100%",
    height: 150,
    borderRadius: 8,
  },
  imageGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 15,
  },
  imageContainer: {
    position: "relative",
    width: "48%",
  },
  gridImage: {
    width: "100%",
    height: 120,
    borderRadius: 8,
  },
  removeImageButton: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
  },
  textAreaContainer: { marginBottom: 15 },
  textArea: {
    borderWidth: 1,
    borderColor: "#1F3A5F",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    minHeight: 100,
    textAlignVertical: "top",
  },
  checkboxGroupContainer: {
    marginBottom: 20,
  },
  checkboxItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginVertical: 15,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: "#1F3A5F",
    borderRadius: 4,
    marginRight: 10,
    marginTop: 2,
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

  reviewSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  reviewSectionTitle: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginBottom: 10,
    textTransform: "uppercase",
  },
  reviewNotes: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: "row",
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  navButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: "center",
    marginHorizontal: 5,
  },
  prevButton: {
    backgroundColor: "#F8F9FB",
    borderWidth: 1,
    borderColor: "#1F3A5F",
  },
  prevButtonText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
  },
  nextButton: { backgroundColor: "#22B8B2" },
  nextButtonText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  submitButton: { backgroundColor: "#1F3A5F" },
  submitButtonText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
