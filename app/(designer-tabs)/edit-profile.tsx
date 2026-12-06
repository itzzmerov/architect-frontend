import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuthStore } from "../../store/authStore";
import OutlinedInput from "../../components/auth/OutlinedInput";
import CustomDropdown from "../../components/auth/CustomDropdown";
import DatePickerInput from "../../components/auth/DatePickerInput";
import SexSelector from "../../components/auth/SexSelector";
import philippineAddresses from "../../data/philippine_addresses.json";
import api from "../../utils/api";

const addresses = philippineAddresses as any;

const ImageUploadField = ({
  label,
  imageUri,
  onPickImage,
  onClearImage,
  uploading,
}: {
  label: string;
  imageUri: string;
  onPickImage: () => void;
  onClearImage: () => void;
  uploading?: boolean;
}) => {
  const getFileName = (uri: string) => {
    const parts = uri.split("/");
    const filename = parts[parts.length - 1];
    return filename || "image.jpg";
  };

  return (
    <View style={styles.imageUploadContainer}>
      <Text style={styles.label}>{label}</Text>
      {imageUri ? (
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri: imageUri }} style={styles.imagePreview} />
          <View style={styles.imageInfo}>
            <Text style={styles.imageFileName} numberOfLines={1}>
              {getFileName(imageUri)}
            </Text>
            <View style={styles.imageActions}>
              <TouchableOpacity
                style={styles.changeImageButton}
                onPress={onPickImage}
                disabled={uploading}
              >
                <Text style={styles.changeImageText}>Change</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={onClearImage}
                disabled={uploading}
              >
                <Text style={styles.removeImageText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.uploadButton}
          onPress={onPickImage}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator size="small" color="#1F3A5F" />
          ) : (
            <Text style={styles.uploadButtonText}>Select Image</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

export default function DesignerEditProfileScreen() {
  const router = useRouter();
  const { user, updateProfile } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [uploadingFields, setUploadingFields] = useState<{
    [key: string]: boolean;
  }>({});
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [showLicenseModal, setShowLicenseModal] = useState(false);

  const [tempAddress, setTempAddress] = useState({
    region: "",
    province: "",
    city: "",
    barangay: "",
    street_address: "",
    zip_code: "",
  });

  const [tempLicense, setTempLicense] = useState({
    license_type: "",
    prc_license_number: "",
    license_expiration_date: "",
    prc_license_front: "",
    prc_license_back: "",
    certificate_of_registration: "",
  });

  const [formData, setFormData] = useState({
    username: user?.username || "",
    email: user?.email || "",
    first_name: user?.first_name || "",
    middle_name: user?.middle_name || "",
    last_name: user?.last_name || "",
    suffix: user?.suffix || "",
    date_of_birth: user?.date_of_birth || "",
    sex: user?.sex || "",
    phone_number: user?.phone_number || "",
    region: user?.region || "",
    province: user?.province || "",
    city: user?.city || "",
    barangay: user?.barangay || "",
    street_address: user?.street_address || "",
    zip_code: user?.zip_code || "",
    profession: user?.profession || "",
    company_name: user?.company_name || "",
    years_of_experience: user?.years_of_experience?.toString() || "",
    professional_bio: user?.professional_bio || "",
    license_type: user?.license_type || "",
    prc_license_number: user?.prc_license_number || "",
    license_expiration_date: user?.license_expiration_date || "",
    prc_license_front: user?.prc_license_front || "",
    prc_license_back: user?.prc_license_back || "",
    certificate_of_registration: user?.certificate_of_registration || "",
  });

  const updateField = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const updateTempAddress = (field: string, value: string) => {
    setTempAddress((prev) => ({ ...prev, [field]: value }));
  };

  const updateTempLicense = (field: string, value: string) => {
    setTempLicense((prev) => ({ ...prev, [field]: value }));
  };

  const regions = Object.keys(addresses).map((regionCode: string) => ({
    code: regionCode,
    name: addresses[regionCode].region_name || regionCode,
  }));
  const filteredProvinces = tempAddress.region
    ? Object.keys(addresses[tempAddress.region]?.province_list || {})
    : [];
  const filteredCities =
    tempAddress.province && tempAddress.region
      ? Object.keys(
          addresses[tempAddress.region]?.province_list[tempAddress.province]
            ?.municipality_list || {},
        )
      : [];
  const filteredBarangays =
    tempAddress.city && tempAddress.province && tempAddress.region
      ? addresses[tempAddress.region]?.province_list[tempAddress.province]
          ?.municipality_list[tempAddress.city]?.barangay_list || []
      : [];

  const uploadImageToCloudinary = async (
    imageUri: string,
    documentType: string,
  ): Promise<string | null> => {
    try {
      const formDataUpload = new FormData();
      formDataUpload.append("document", {
        uri: imageUri,
        type: "image/jpeg",
        name: imageUri.split("/").pop() || "image.jpg",
      } as any);
      formDataUpload.append("document_type", documentType);

      const response = await api.post("auth/upload-document/", formDataUpload, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data.url;
    } catch (error) {
      console.error("Upload error:", error);
      return null;
    }
  };

  const handleImagePick = async (
    field: keyof typeof tempLicense,
    documentType: string,
  ) => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert(
        "Permission Required",
        "Permission to access camera roll is required!",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setUploadingFields((prev) => ({ ...prev, [field]: true }));
      const cloudinaryUrl = await uploadImageToCloudinary(
        result.assets[0].uri,
        documentType,
      );
      if (cloudinaryUrl) {
        updateTempLicense(field, cloudinaryUrl);
      } else {
        Alert.alert("Error", "Failed to upload image. Please try again.");
      }
      setUploadingFields((prev) => ({ ...prev, [field]: false }));
    }
  };

  const handleImageClear = (field: keyof typeof tempLicense) => {
    updateTempLicense(field, "");
  };

  const openAddressModal = () => {
    setTempAddress({
      region: formData.region,
      province: formData.province,
      city: formData.city,
      barangay: formData.barangay,
      street_address: formData.street_address,
      zip_code: formData.zip_code,
    });
    setShowAddressModal(true);
  };

  const saveAddressModal = () => {
    if (
      !tempAddress.region ||
      !tempAddress.province ||
      !tempAddress.city ||
      !tempAddress.barangay ||
      !tempAddress.street_address ||
      !tempAddress.zip_code
    ) {
      Alert.alert("Error", "Please fill in all required address fields.");
      return;
    }
    setFormData((prev) => ({ ...prev, ...tempAddress }));
    setShowAddressModal(false);
  };

  const openLicenseModal = () => {
    setTempLicense({
      license_type: formData.license_type,
      prc_license_number: formData.prc_license_number,
      license_expiration_date: formData.license_expiration_date,
      prc_license_front: formData.prc_license_front,
      prc_license_back: formData.prc_license_back,
      certificate_of_registration: formData.certificate_of_registration,
    });
    setShowLicenseModal(true);
  };

  const saveLicenseModal = () => {
    if (
      !tempLicense.license_type ||
      !tempLicense.prc_license_number ||
      !tempLicense.license_expiration_date ||
      !tempLicense.prc_license_front
    ) {
      Alert.alert(
        "Error",
        "Please fill in all required license fields and upload the front of your license.",
      );
      return;
    }
    setFormData((prev) => ({ ...prev, ...tempLicense }));
    setShowLicenseModal(false);
  };

  const handleSave = async () => {
    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      Alert.alert("Error", "First name and last name are required.");
      return;
    }
    if (!formData.profession.trim()) {
      Alert.alert("Error", "Profession is required for designers.");
      return;
    }

    setLoading(true);
    try {
      const dataToSubmit = { ...formData };
      if (dataToSubmit.years_of_experience) {
        dataToSubmit.years_of_experience = parseInt(
          dataToSubmit.years_of_experience,
        );
      }

      const response = await updateProfile(dataToSubmit);
      if (response.success) {
        Alert.alert("Success", "Profile updated successfully!", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        const errorMessage =
          response.errors?.non_field_errors?.[0] ||
          response.errors?.username?.[0] ||
          response.errors?.email?.[0] ||
          "Failed to update profile.";
        Alert.alert("Error", errorMessage);
      }
    } catch (error: any) {
      console.error("Update error:", error);
      Alert.alert("Error", "Failed to update profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const remainingUsernameChanges = 5 - (user?.username_changes_count || 0);
  const remainingEmailChanges = 5 - (user?.email_changes_count || 0);

  const hasChanges = useMemo(() => {
    if (!user) return false;
    const fieldsToCheck: (keyof typeof formData)[] = [
      "username",
      "email",
      "first_name",
      "middle_name",
      "last_name",
      "suffix",
      "date_of_birth",
      "sex",
      "phone_number",
      "region",
      "province",
      "city",
      "barangay",
      "street_address",
      "zip_code",
      "profession",
      "company_name",
      "years_of_experience",
      "professional_bio",
      "license_type",
      "prc_license_number",
      "license_expiration_date",
      "prc_license_front",
      "prc_license_back",
      "certificate_of_registration",
    ];
    return fieldsToCheck.some((field) => {
      const formVal =
        formData[field] !== undefined ? String(formData[field]).trim() : "";
      const userObj = user as any;
      const userVal =
        userObj[field] !== undefined && userObj[field] !== null
          ? String(userObj[field]).trim()
          : "";
      return formVal !== userVal;
    });
  }, [formData, user]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(designer-tabs)/profile")}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Profile Picture Section */}
          <View style={styles.profileImageSection}>
            <View style={styles.profileImageContainer}>
              {user?.profile_picture ? (
                <Image
                  source={{ uri: user.profile_picture }}
                  style={styles.profileImage}
                />
              ) : (
                <View style={styles.profileImagePlaceholder}>
                  <Ionicons name="person" size={50} color="#FFFFFF" />
                </View>
              )}
            </View>
            <Text style={styles.profilePictureNote}>
              Profile photo can be changed from the profile page
            </Text>
          </View>

          {/* Account Information */}
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Account Information</Text>
            <View style={styles.formCard}>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label={`Username (${remainingUsernameChanges} change${remainingUsernameChanges !== 1 ? "s" : ""} remaining)`}
                  value={formData.username}
                  onChangeText={(v) => updateField("username", v)}
                  editable={remainingUsernameChanges > 0}
                />
                {remainingUsernameChanges === 0 && (
                  <Text style={styles.warningText}>
                    Maximum username changes reached
                  </Text>
                )}
              </View>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label={`Email Address (${remainingEmailChanges} change${remainingEmailChanges !== 1 ? "s" : ""} remaining)`}
                  value={formData.email}
                  onChangeText={(v) => updateField("email", v)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={remainingEmailChanges > 0}
                />
                {remainingEmailChanges === 0 && (
                  <Text style={styles.warningText}>
                    Maximum email changes reached
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Personal Information */}
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Personal Information</Text>
            <View style={styles.formCard}>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="First Name *"
                  value={formData.first_name}
                  onChangeText={(v) => updateField("first_name", v)}
                />
              </View>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="Middle Name"
                  value={formData.middle_name}
                  onChangeText={(v) => updateField("middle_name", v)}
                />
              </View>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="Last Name *"
                  value={formData.last_name}
                  onChangeText={(v) => updateField("last_name", v)}
                />
              </View>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="Suffix (e.g., Jr., Sr., III)"
                  value={formData.suffix}
                  onChangeText={(v) => updateField("suffix", v)}
                />
              </View>
              <View style={styles.inputGroup}>
                <DatePickerInput
                  label="Date of Birth"
                  value={formData.date_of_birth}
                  onChange={(dateString) =>
                    updateField("date_of_birth", dateString)
                  }
                />
              </View>
              <View style={styles.inputGroup}>
                <SexSelector
                  selectedSex={formData.sex}
                  onSelectSex={(sex) => updateField("sex", sex)}
                />
              </View>
            </View>
          </View>

          {/* Professional Information */}
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Professional Information</Text>
            <View style={styles.formCard}>
              <View style={styles.inputGroup}>
                <CustomDropdown
                  label="Profession *"
                  options={[
                    "Architect",
                    "Interior Designer",
                    "Civil Engineer",
                    "Structural Engineer",
                    "Landscape Architect",
                    "Other Design Professional",
                  ]}
                  selectedValue={formData.profession}
                  onSelect={(val) => updateField("profession", val)}
                />
              </View>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="Company/Firm Name"
                  value={formData.company_name}
                  onChangeText={(v) => updateField("company_name", v)}
                />
              </View>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="Years of Experience"
                  value={formData.years_of_experience}
                  onChangeText={(v) => updateField("years_of_experience", v)}
                  keyboardType="number-pad"
                />
              </View>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="Professional Bio"
                  value={formData.professional_bio}
                  onChangeText={(v) => updateField("professional_bio", v)}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>
          </View>

          {/* Contact Information */}
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Contact Information</Text>
            <View style={styles.formCard}>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="Phone Number"
                  value={formData.phone_number}
                  onChangeText={(v) => updateField("phone_number", v)}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>

          {/* 🔧 Address Summary & Edit Modal Trigger */}
          <View style={styles.formSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Address</Text>
              <TouchableOpacity
                style={styles.editButton}
                onPress={openAddressModal}
              >
                <Ionicons name="create-outline" size={18} color="#22B8B2" />
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryText}>
                {formData.street_address || "Not set"}
              </Text>
              <Text style={styles.summaryText}>
                {formData.barangay ? `${formData.barangay}, ` : ""}
                {formData.city || ""}
              </Text>
              <Text style={styles.summaryText}>
                {formData.province ? `${formData.province}, ` : ""}
                {formData.region || ""} {formData.zip_code || ""}
              </Text>
            </View>
          </View>

          {/* 🔧 License Summary & Edit Modal Trigger */}
          <View style={styles.formSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>License Information</Text>
              <TouchableOpacity
                style={styles.editButton}
                onPress={openLicenseModal}
              >
                <Ionicons name="create-outline" size={18} color="#22B8B2" />
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Type:</Text>
                <Text style={styles.summaryValue}>
                  {formData.license_type || "Not set"}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>PRC Number:</Text>
                <Text style={styles.summaryValue}>
                  {formData.prc_license_number || "Not set"}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Expiration:</Text>
                <Text style={styles.summaryValue}>
                  {formData.license_expiration_date || "Not set"}
                </Text>
              </View>
              {formData.prc_license_front && (
                <Image
                  source={{ uri: formData.prc_license_front }}
                  style={styles.summaryImage}
                />
              )}
            </View>
          </View>

          {/* Verification Documents (Read-Only Previews) */}
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Verification Documents</Text>
            <View style={styles.formCard}>
              <Text style={styles.docSectionLabel}>Government ID</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  ID Type: {user?.gov_id_type || "Not provided"}
                </Text>
                <Text style={styles.inputLabel}>
                  ID Number: {user?.gov_id_number || "Not provided"}
                </Text>
              </View>
              <View style={styles.documentGrid}>
                {user?.gov_id_front && (
                  <DocumentPreview label="ID Front" uri={user.gov_id_front} />
                )}
                {user?.gov_id_back && (
                  <DocumentPreview label="ID Back" uri={user.gov_id_back} />
                )}
                {user?.selfie_with_id && (
                  <DocumentPreview
                    label="Selfie with ID"
                    uri={user.selfie_with_id}
                  />
                )}
              </View>
              <View style={styles.documentGrid}>
                {user?.prc_license_front && (
                  <DocumentPreview
                    label="License (Front)"
                    uri={user.prc_license_front}
                  />
                )}
                {user?.prc_license_back && (
                  <DocumentPreview
                    label="License (Back)"
                    uri={user.prc_license_back}
                  />
                )}
                {user?.certificate_of_registration && (
                  <DocumentPreview
                    label="Certificate of Registration"
                    uri={user.certificate_of_registration}
                  />
                )}
              </View>

              <View style={styles.verificationNote}>
                <Ionicons name="information-circle" size={16} color="#6B7280" />
                <Text style={styles.verificationNoteText}>
                  Document images cannot be changed here. Contact support to
                  update your uploaded files.
                </Text>
              </View>
            </View>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Save Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.saveBtn,
              (loading || !hasChanges) && styles.btnDisabled,
            ]}
            onPress={handleSave}
            disabled={loading || !hasChanges}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color="#FFFFFF"
                />
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* 🔧 Address Edit Modal */}
      <Modal
        visible={showAddressModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddressModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Address</Text>
              <TouchableOpacity
                onPress={() => setShowAddressModal(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
            >
              <CustomDropdown
                label="Region *"
                options={regions.map((r: any) => r.name)}
                selectedValue={
                  regions.find((r: any) => r.code === tempAddress.region)
                    ?.name || ""
                }
                onSelect={(val: string) => {
                  const selectedRegion = regions.find(
                    (r: any) => r.name === val,
                  );
                  if (selectedRegion) {
                    updateTempAddress("region", selectedRegion.code);
                    updateTempAddress("province", "");
                    updateTempAddress("city", "");
                    updateTempAddress("barangay", "");
                  }
                }}
              />
              <CustomDropdown
                label="Province *"
                options={filteredProvinces}
                selectedValue={tempAddress.province}
                onSelect={(val: string) => {
                  updateTempAddress("province", val);
                  updateTempAddress("city", "");
                  updateTempAddress("barangay", "");
                }}
              />
              <CustomDropdown
                label="City / Municipality *"
                options={filteredCities}
                selectedValue={tempAddress.city}
                onSelect={(val: string) => {
                  updateTempAddress("city", val);
                  updateTempAddress("barangay", "");
                }}
              />
              <CustomDropdown
                label="Barangay *"
                options={filteredBarangays}
                selectedValue={tempAddress.barangay}
                onSelect={(val: string) => updateTempAddress("barangay", val)}
              />
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="Street Address *"
                  value={tempAddress.street_address}
                  onChangeText={(v) => updateTempAddress("street_address", v)}
                />
              </View>
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="ZIP Code *"
                  value={tempAddress.zip_code}
                  onChangeText={(v) => updateTempAddress("zip_code", v)}
                  keyboardType="number-pad"
                />
              </View>
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowAddressModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={saveAddressModal}
              >
                <Text style={styles.modalSaveText}>Save Address</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 🔧 License Edit Modal */}
      <Modal
        visible={showLicenseModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLicenseModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit License Information</Text>
              <TouchableOpacity
                onPress={() => setShowLicenseModal(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
            >
              <CustomDropdown
                label="Professional License Type *"
                options={[
                  "PRC Architect License",
                  "PRC Interior Designer License",
                  "PRC Civil Engineer License",
                  "Others",
                ]}
                selectedValue={tempLicense.license_type}
                onSelect={(val) => updateTempLicense("license_type", val)}
              />
              <View style={styles.inputGroup}>
                <OutlinedInput
                  label="PRC License Number *"
                  value={tempLicense.prc_license_number}
                  onChangeText={(v) =>
                    updateTempLicense("prc_license_number", v)
                  }
                />
              </View>
              <DatePickerInput
                label="License Expiration Date *"
                value={tempLicense.license_expiration_date}
                onChange={(dateString) =>
                  updateTempLicense("license_expiration_date", dateString)
                }
                allowFuture={true}
              />
              <ImageUploadField
                label="Upload PRC License Card (Front) *"
                imageUri={tempLicense.prc_license_front}
                onPickImage={() =>
                  handleImagePick("prc_license_front", "prc_license")
                }
                onClearImage={() => handleImageClear("prc_license_front")}
                uploading={uploadingFields["prc_license_front"]}
              />
              <ImageUploadField
                label="Upload PRC License Card (Back)"
                imageUri={tempLicense.prc_license_back}
                onPickImage={() =>
                  handleImagePick("prc_license_back", "prc_license")
                }
                onClearImage={() => handleImageClear("prc_license_back")}
                uploading={uploadingFields["prc_license_back"]}
              />
              <ImageUploadField
                label="Upload Certificate of Registration (Optional)"
                imageUri={tempLicense.certificate_of_registration}
                onPickImage={() =>
                  handleImagePick("certificate_of_registration", "certificate")
                }
                onClearImage={() =>
                  handleImageClear("certificate_of_registration")
                }
                uploading={uploadingFields["certificate_of_registration"]}
              />
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowLicenseModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={saveLicenseModal}
              >
                <Text style={styles.modalSaveText}>Save License</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

// Helper component for document previews
const DocumentPreview = ({ label, uri }: { label: string; uri: string }) => (
  <View style={styles.documentPreviewItem}>
    <Image source={{ uri }} style={styles.documentImage} />
    <Text style={styles.documentLabel}>{label}</Text>
  </View>
);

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
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  profileImageSection: { alignItems: "center", marginBottom: 30 },
  profileImageContainer: { position: "relative", marginBottom: 12 },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: "#22B8B2",
  },
  profileImagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "#22B8B2",
  },
  profilePictureNote: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#9CA3AF",
    fontStyle: "italic",
  },
  formSection: { marginBottom: 20 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    marginLeft: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Montserrat-ExtraBold",
    color: "#1F3A5F",
  },
  editButton: { flexDirection: "row", alignItems: "center", gap: 4 },
  editButtonText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    marginBottom: 4,
  },
  summaryRow: { flexDirection: "row", marginBottom: 8 },
  summaryLabel: {
    width: 100,
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
  },
  summaryValue: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
  },
  summaryImage: {
    width: "100%",
    height: 120,
    borderRadius: 8,
    marginTop: 8,
    backgroundColor: "#F3F4F6",
  },
  inputGroup: { marginBottom: 20 },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
  },
  warningText: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#EF4444",
    marginTop: 4,
  },

  // Image Upload Styles
  imageUploadContainer: { marginBottom: 15 },
  imagePreviewContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FB",
    borderWidth: 1,
    borderColor: "#1F3A5F",
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
  },
  imagePreview: { width: 80, height: 80, borderRadius: 8, marginRight: 10 },
  imageInfo: { flex: 1 },
  imageFileName: { fontSize: 12, color: "#6B7280", marginBottom: 10 },
  imageActions: { flexDirection: "row" },
  changeImageButton: {
    backgroundColor: "#22B8B2",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
  },
  changeImageText: { fontSize: 12, color: "#FFFFFF" },
  removeImageButton: {
    backgroundColor: "#FF3B30",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  removeImageText: { fontSize: 12, color: "#FFFFFF" },
  uploadButton: {
    backgroundColor: "#F8F9FB",
    borderWidth: 1,
    borderColor: "#1F3A5F",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    alignItems: "center",
  },
  uploadButtonText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
  },

  // Document Previews
  docSectionLabel: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginBottom: 12,
    textTransform: "uppercase",
  },
  documentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 12,
  },
  documentPreviewItem: { width: "48%" },
  documentImage: {
    width: "100%",
    height: 120,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    marginBottom: 6,
  },
  documentLabel: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    textAlign: "center",
  },
  verificationNote: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  verificationNoteText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#92400E",
  },

  // Button Container
  buttonContainer: {
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  saveBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#22B8B2",
    paddingVertical: 16,
    borderRadius: 30,
    gap: 8,
  },
  saveBtnText: { fontSize: 16, fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  btnDisabled: { opacity: 0.6 },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 30,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  modalCloseBtn: { padding: 4 },
  modalContent: { paddingHorizontal: 20, paddingTop: 20 },
  modalActions: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 30,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
    alignItems: "center",
  },
  modalSaveText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
