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
import { useAuthStore } from "../../store/authStore";
import OutlinedInput from "../../components/auth/OutlinedInput";
import CustomDropdown from "../../components/auth/CustomDropdown";
import DatePickerInput from "../../components/auth/DatePickerInput";
import SexSelector from "../../components/auth/SexSelector";
import philippineAddresses from "../../data/philippine_addresses.json";

const addresses = philippineAddresses as any;

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, setUser, updateProfile } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);

  const [tempAddress, setTempAddress] = useState({
    region: "",
    province: "",
    city: "",
    barangay: "",
    street_address: "",
    zip_code: "",
  });

  const [formData, setFormData] = useState({
    // Account Information
    username: user?.username || "",
    email: user?.email || "",

    // Personal Information
    first_name: user?.first_name || "",
    middle_name: user?.middle_name || "",
    last_name: user?.last_name || "",
    suffix: user?.suffix || "",
    date_of_birth: user?.date_of_birth || "",
    sex: user?.sex || "",

    // Contact Information
    phone_number: user?.phone_number || "",

    // Address
    region: user?.region || "",
    province: user?.province || "",
    city: user?.city || "",
    barangay: user?.barangay || "",
    street_address: user?.street_address || "",
    zip_code: user?.zip_code || "",

    // Designer-Specific (only relevant for designers)
    profession: user?.profession || "",
    company_name: user?.company_name || "",
    years_of_experience: user?.years_of_experience?.toString() || "",
    professional_bio: user?.professional_bio || "",
  });

  const updateField = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const updateTempAddress = (field: string, value: string) => {
    setTempAddress((prev) => ({ ...prev, [field]: value }));
  };

  // Address dropdown logic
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

  const handleSave = async () => {
    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      Alert.alert("Error", "First name and last name are required.");
      return;
    }

    setLoading(true);
    try {
      const dataToSubmit = { ...formData };
      if (user?.role === "designer" && dataToSubmit.years_of_experience) {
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
    ];

    if (user.role === "designer") {
      fieldsToCheck.push(
        "profession",
        "company_name",
        "years_of_experience",
        "professional_bio",
      );
    }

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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(client-tabs)/profile")}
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
          {/* Profile Picture Section (Display Only) */}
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

          {/* Account Information Section */}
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

          {/* Personal Information Section */}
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

          {/* Contact Information Section */}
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

          {/* Verification Documents Section (Read-Only) */}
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

              {/* Designer-Specific Documents */}
              {user?.role === "designer" && (
                <>
                  <View style={styles.divider} />
                  <Text style={styles.docSectionLabel}>
                    PRC License & Certificate
                  </Text>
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
                </>
              )}

              <View style={styles.verificationNote}>
                <Ionicons name="information-circle" size={16} color="#6B7280" />
                <Text style={styles.verificationNoteText}>
                  Verification documents cannot be changed. Contact support if
                  you need to update them.
                </Text>
              </View>
            </View>
          </View>

          {/* Designer-Specific Section (Only show for designers) */}
          {user?.role === "designer" && (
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
          )}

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
  container: {
    flex: 1,
    backgroundColor: "#F8F9FB",
  },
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
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },

  // Profile Image Section
  profileImageSection: {
    alignItems: "center",
    marginBottom: 30,
  },
  profileImageContainer: {
    position: "relative",
    marginBottom: 12,
  },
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

  // Form Section
  formSection: {
    marginBottom: 20,
  },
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
  inputGroup: {
    marginBottom: 20,
  },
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

  // Document Images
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
  divider: { height: 1, backgroundColor: "#E5E7EB", marginVertical: 16 },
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
  saveBtnText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  btnDisabled: {
    opacity: 0.6,
  },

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
