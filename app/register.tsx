import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../store/authStore";
import OutlinedInput from "../components/auth/OutlinedInput";
import RoleSelector from "../components/auth/RoleSelector";
import * as ImagePicker from "expo-image-picker";
import SexSelector from "../components/auth/SexSelector";
import CustomDropdown from "../components/auth/CustomDropdown";
import DatePickerInput from "../components/auth/DatePickerInput";
import philippineAddresses from "../data/philippine_addresses.json";
import api from "../utils/api";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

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

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { register, isLoading } = useAuthStore();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState("client");
  const [uploading, setUploading] = useState(false);
  const [uploadingFields, setUploadingFields] = useState<{
    [key: string]: boolean;
  }>({});

  const isReRegister = params.reRegister === "true";
  const prefilledData =
    isReRegister && params.userData
      ? JSON.parse(params.userData as string)
      : null;

  const [formData, setFormData] = useState({
    first_name: prefilledData?.first_name || "",
    middle_name: prefilledData?.middle_name || "",
    last_name: prefilledData?.last_name || "",
    suffix: prefilledData?.suffix || "",
    date_of_birth: prefilledData?.date_of_birth || "",
    sex: prefilledData?.sex || "",
    email: prefilledData?.email || "",
    phone_number: prefilledData?.phone_number || "",
    region: prefilledData?.region || "",
    province: prefilledData?.province || "",
    city: prefilledData?.city || "",
    barangay: prefilledData?.barangay || "",
    street_address: prefilledData?.street_address || "",
    zip_code: prefilledData?.zip_code || "",
    profession: "",
    company_name: "",
    years_of_experience: "",
    professional_bio: "",
    license_type: "",
    prc_license_number: "",
    license_expiration_date: "",
    gov_id_type: "",
    gov_id_number: "",
    username: prefilledData?.username || "",
    password: "",
    password2: "",
    agreed_to_terms: false,
    agreed_to_privacy: false,
    agreed_to_verification: false,
    info_certified_true: false,
    license_certified_valid: false,
    gov_id_front: "",
    gov_id_back: "",
    selfie_with_id: "",
    prc_license_front: "",
    prc_license_back: "",
    certificate_of_registration: "",
  });

  useEffect(() => {
    if (prefilledData?.role) {
      setRole(prefilledData.role);
    }
  }, []);

  const regions = Object.keys(addresses).map((regionCode: string) => ({
    code: regionCode,
    name: addresses[regionCode].region_name || regionCode,
  }));
  const filteredProvinces = formData.region
    ? Object.keys(addresses[formData.region]?.province_list || {})
    : [];
  const filteredCities =
    formData.province && formData.region
      ? Object.keys(
          addresses[formData.region]?.province_list[formData.province]
            ?.municipality_list || {},
        )
      : [];
  const filteredBarangays =
    formData.city && formData.province && formData.region
      ? addresses[formData.region]?.province_list[formData.province]
          ?.municipality_list[formData.city]?.barangay_list || []
      : [];

  const updateField = (
    field: keyof typeof formData,
    value: string | boolean,
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Upload image to Cloudinary and return URL
  const uploadImageToCloudinary = async (
    imageUri: string,
    documentType: string,
  ): Promise<string | null> => {
    try {
      const formData = new FormData();
      formData.append("document", {
        uri: imageUri,
        type: "image/jpeg",
        name: imageUri.split("/").pop() || "image.jpg",
      } as any);
      formData.append("document_type", documentType);

      const response = await api.post("auth/upload-document/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      return response.data.url;
    } catch (error) {
      console.error("Upload error:", error);
      return null;
    }
  };

  const handleImagePick = async (
    field: keyof typeof formData,
    documentType: string,
  ) => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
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
      // Set uploading state for this field
      setUploadingFields((prev) => ({ ...prev, [field]: true }));

      // Upload to Cloudinary
      const cloudinaryUrl = await uploadImageToCloudinary(
        result.assets[0].uri,
        documentType,
      );

      if (cloudinaryUrl) {
        updateField(field, cloudinaryUrl);
      } else {
        Alert.alert("Error", "Failed to upload image. Please try again.");
      }

      // Clear uploading state
      setUploadingFields((prev) => ({ ...prev, [field]: false }));
    }
  };

  const handleImageClear = (field: keyof typeof formData) =>
    updateField(field, "");

  const validateStep = () => {
    switch (step) {
      case 1:
        if (
          !formData.first_name ||
          !formData.last_name ||
          !formData.date_of_birth ||
          !formData.sex
        ) {
          Alert.alert("Error", "Please fill in all required fields");
          return false;
        }
        break;
      case 2:
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
          Alert.alert(
            "Error",
            "Please enter a valid email address (e.g., user@example.com)",
          );
          return false;
        }
        if (
          !formData.phone_number ||
          !formData.region ||
          !formData.province ||
          !formData.city ||
          !formData.barangay ||
          !formData.street_address ||
          !formData.zip_code
        ) {
          Alert.alert("Error", "Please fill in all required fields");
          return false;
        }
        break;
      case 3:
        if (role === "designer") {
          if (!formData.profession || !formData.years_of_experience) {
            Alert.alert("Error", "Please fill in all required fields");
            return false;
          }
        } else {
          if (
            !formData.gov_id_type ||
            !formData.gov_id_number ||
            !formData.gov_id_front
          ) {
            Alert.alert("Error", "Please fill in all required fields");
            return false;
          }
        }
        break;
      case 4:
        if (role === "designer") {
          if (
            !formData.license_type ||
            !formData.prc_license_number ||
            !formData.license_expiration_date ||
            !formData.prc_license_front
          ) {
            Alert.alert("Error", "Please fill in all required fields");
            return false;
          }
        } else {
          if (!formData.username || !formData.password || !formData.password2) {
            Alert.alert("Error", "Please fill in all required fields");
            return false;
          }
        }
        break;
      case 5:
        if (
          !formData.gov_id_type ||
          !formData.gov_id_number ||
          !formData.gov_id_front
        ) {
          Alert.alert("Error", "Please fill in all required fields");
          return false;
        }
        break;
      case 6:
        if (!formData.username || !formData.password || !formData.password2) {
          Alert.alert("Error", "Please fill in all required fields");
          return false;
        }
        break;
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep()) setStep(step + 1);
  };
  const prevStep = () => setStep(step - 1);

  const handleRegister = async () => {
    if (!formData.agreed_to_terms || !formData.agreed_to_privacy) {
      Alert.alert(
        "Error",
        "You must agree to the Terms and Conditions and Privacy Policy",
      );
      return;
    }
    if (role === "client" && !formData.info_certified_true) {
      Alert.alert(
        "Error",
        "You must certify that all information provided is true",
      );
      return;
    }
    if (
      role === "designer" &&
      (!formData.license_certified_valid || !formData.agreed_to_verification)
    ) {
      Alert.alert(
        "Error",
        "You must certify your license is valid and agree to verification",
      );
      return;
    }

    setUploading(true);
    const result = await register({ ...formData, role });
    setUploading(false);

    if (result.success) {
      Alert.alert(
        "Registration Successful",
        "Your account has been created and is pending verification.",
        [{ text: "OK", onPress: () => router.replace("/landing") }],
      );
    } else {
      const errorData = result.errors;
      let errorMsg = "Registration failed.";
      if (errorData?.non_field_errors)
        errorMsg = errorData.non_field_errors.join("\n");
      else if (errorData?.username) errorMsg = errorData.username.join("\n");
      else if (errorData?.email) errorMsg = errorData.email.join("\n");
      else if (errorData?.password) errorMsg = errorData.password.join("\n");
      else if (errorData?.gov_id_type)
        errorMsg = errorData.gov_id_type.join("\n");
      else if (errorData?.gov_id_front)
        errorMsg = errorData.gov_id_front.join("\n");
      else if (errorData?.prc_license_front)
        errorMsg = errorData.prc_license_front.join("\n");
      else if (errorData?.profession)
        errorMsg = errorData.profession.join("\n");
      else if (errorData?.license_type)
        errorMsg = errorData.license_type.join("\n");
      else if (errorData?.agreed_to_terms)
        errorMsg = errorData.agreed_to_terms.join("\n");
      else if (errorData?.agreed_to_privacy)
        errorMsg = errorData.agreed_to_privacy.join("\n");
      else if (errorData?.info_certified_true)
        errorMsg = errorData.info_certified_true.join("\n");
      else if (errorData?.license_certified_valid)
        errorMsg = errorData.license_certified_valid.join("\n");
      else if (errorData?.agreed_to_verification)
        errorMsg = errorData.agreed_to_verification.join("\n");

      Alert.alert("Error", errorMsg);
    }
  };

  const renderStepIndicator = () => {
    const totalSteps = role === "client" ? 4 : 6;
    return (
      <View style={styles.stepIndicator}>
        {Array.from({ length: totalSteps }).map((_, index) => (
          <View
            key={index}
            style={[styles.stepDot, index + 1 <= step && styles.stepDotActive]}
          />
        ))}
      </View>
    );
  };

  const renderPersonalInfoStep = () => (
    <View>
      <Text style={styles.registerTitle}>Create Account</Text>
      <RoleSelector selectedRole={role} onSelectRole={setRole} />
      <Text style={styles.stepTitle}>Personal Information</Text>
      <OutlinedInput
        label="First Name *"
        value={formData.first_name}
        onChangeText={(v) => updateField("first_name", v)}
      />
      <OutlinedInput
        label="Middle Name"
        value={formData.middle_name}
        onChangeText={(v) => updateField("middle_name", v)}
      />
      <OutlinedInput
        label="Last Name *"
        value={formData.last_name}
        onChangeText={(v) => updateField("last_name", v)}
      />
      <OutlinedInput
        label="Suffix (e.g., Jr., Sr., III)"
        value={formData.suffix}
        onChangeText={(v) => updateField("suffix", v)}
      />
      <DatePickerInput
        label="Date of Birth *"
        value={formData.date_of_birth}
        onChange={(dateString) => updateField("date_of_birth", dateString)}
      />
      <SexSelector
        selectedSex={formData.sex}
        onSelectSex={(sex) => updateField("sex", sex)}
      />
    </View>
  );

  const renderContactAddressStep = () => (
    <View>
      <Text style={styles.stepTitle}>Contact Information</Text>
      <OutlinedInput
        label="Email Address *"
        value={formData.email}
        onChangeText={(v) => updateField("email", v)}
        keyboardType="email-address"
      />
      <OutlinedInput
        label="Phone Number *"
        value={formData.phone_number}
        onChangeText={(v) => updateField("phone_number", v)}
        keyboardType="phone-pad"
      />
      <Text style={styles.stepTitle}>Address</Text>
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
        options={filteredProvinces}
        selectedValue={formData.province}
        onSelect={(val: string) => {
          updateField("province", val);
          updateField("city", "");
          updateField("barangay", "");
        }}
      />
      <CustomDropdown
        label="City / Municipality *"
        options={filteredCities}
        selectedValue={formData.city}
        onSelect={(val: string) => {
          updateField("city", val);
          updateField("barangay", "");
        }}
      />
      <CustomDropdown
        label="Barangay *"
        options={filteredBarangays}
        selectedValue={formData.barangay}
        onSelect={(val: string) => updateField("barangay", val)}
      />
      <OutlinedInput
        label="Street Address *"
        value={formData.street_address}
        onChangeText={(v) => updateField("street_address", v)}
      />
      <OutlinedInput
        label="ZIP Code *"
        value={formData.zip_code}
        onChangeText={(v) => updateField("zip_code", v)}
        keyboardType="number-pad"
      />
    </View>
  );

  const renderProfessionalInfoStep = () => (
    <View>
      <Text style={styles.stepTitle}>Professional Information</Text>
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
      <OutlinedInput
        label="Company/Firm Name"
        value={formData.company_name}
        onChangeText={(v) => updateField("company_name", v)}
      />
      <OutlinedInput
        label="Years of Experience *"
        value={formData.years_of_experience}
        onChangeText={(v) => updateField("years_of_experience", v)}
        keyboardType="number-pad"
      />
      <View style={styles.textAreaContainer}>
        <Text style={styles.label}>Short Professional Bio</Text>
        <TextInput
          style={styles.textArea}
          value={formData.professional_bio}
          onChangeText={(v) => updateField("professional_bio", v)}
          multiline
          numberOfLines={4}
          placeholder="Tell us about your professional background..."
          placeholderTextColor="#999"
        />
      </View>
    </View>
  );

  const renderLicenseVerificationStep = () => (
    <View>
      <Text style={styles.stepTitle}>License Verification</Text>
      <CustomDropdown
        label="Professional License Type *"
        options={[
          "PRC Architect License",
          "PRC Interior Designer License",
          "PRC Civil Engineer License",
          "Others",
        ]}
        selectedValue={formData.license_type}
        onSelect={(val) => updateField("license_type", val)}
      />
      <OutlinedInput
        label="PRC License Number *"
        value={formData.prc_license_number}
        onChangeText={(v) => updateField("prc_license_number", v)}
      />
      <DatePickerInput
        label="License Expiration Date *"
        value={formData.license_expiration_date}
        onChange={(dateString) =>
          updateField("license_expiration_date", dateString)
        }
        allowFuture={true}
      />
      <ImageUploadField
        label="Upload PRC License Card (Front) *"
        imageUri={formData.prc_license_front}
        onPickImage={() => handleImagePick("prc_license_front", "prc_license")}
        onClearImage={() => handleImageClear("prc_license_front")}
        uploading={uploadingFields["prc_license_front"]}
      />
      <ImageUploadField
        label="Upload PRC License Card (Back) *"
        imageUri={formData.prc_license_back}
        onPickImage={() => handleImagePick("prc_license_back", "prc_license")}
        onClearImage={() => handleImageClear("prc_license_back")}
        uploading={uploadingFields["prc_license_back"]}
      />
      <ImageUploadField
        label="Upload Certificate of Registration (Optional)"
        imageUri={formData.certificate_of_registration}
        onPickImage={() =>
          handleImagePick("certificate_of_registration", "certificate")
        }
        onClearImage={() => handleImageClear("certificate_of_registration")}
        uploading={uploadingFields["certificate_of_registration"]}
      />
    </View>
  );

  const renderIDVerificationStep = () => (
    <View>
      <Text style={styles.stepTitle}>Government ID Verification</Text>
      <CustomDropdown
        label="Valid Government ID Type *"
        options={[
          "Philippine National ID (PhilSys)",
          "Driver's License",
          "Passport",
          "UMID",
          "Postal ID",
          "Voter's ID",
          "PRC ID",
          "Senior Citizen ID",
          "Other Government-Issued ID",
        ]}
        selectedValue={formData.gov_id_type}
        onSelect={(val) => updateField("gov_id_type", val)}
      />
      <OutlinedInput
        label="Government ID Number *"
        value={formData.gov_id_number}
        onChangeText={(v) => updateField("gov_id_number", v)}
      />
      <ImageUploadField
        label="Upload Front of ID *"
        imageUri={formData.gov_id_front}
        onPickImage={() => handleImagePick("gov_id_front", "gov_id")}
        onClearImage={() => handleImageClear("gov_id_front")}
        uploading={uploadingFields["gov_id_front"]}
      />
      <ImageUploadField
        label="Upload Back of ID (if applicable)"
        imageUri={formData.gov_id_back}
        onPickImage={() => handleImagePick("gov_id_back", "gov_id")}
        onClearImage={() => handleImageClear("gov_id_back")}
        uploading={uploadingFields["gov_id_back"]}
      />
      <ImageUploadField
        label="Selfie Holding Government ID (Recommended)"
        imageUri={formData.selfie_with_id}
        onPickImage={() => handleImagePick("selfie_with_id", "selfie")}
        onClearImage={() => handleImageClear("selfie_with_id")}
        uploading={uploadingFields["selfie_with_id"]}
      />
    </View>
  );

  const renderCreateAccountStep = () => (
    <View>
      <Text style={styles.stepTitle}>Create Account</Text>
      <OutlinedInput
        label="Username *"
        value={formData.username}
        onChangeText={(v) => updateField("username", v)}
      />
      <OutlinedInput
        label="Password *"
        value={formData.password}
        onChangeText={(v) => updateField("password", v)}
        secureTextEntry
      />
      <OutlinedInput
        label="Confirm Password *"
        value={formData.password2}
        onChangeText={(v) => updateField("password2", v)}
        secureTextEntry
      />
      <Text style={[styles.stepTitle, { marginTop: 20 }]}>
        Terms & Agreements
      </Text>
      <TouchableOpacity
        style={styles.checkboxContainer}
        onPress={() =>
          updateField("agreed_to_terms", !formData.agreed_to_terms)
        }
      >
        <View
          style={[
            styles.checkbox,
            formData.agreed_to_terms && styles.checkboxChecked,
          ]}
        />
        <Text style={styles.checkboxLabel}>
          I agree to the{" "}
          <Text style={styles.linkText} onPress={() => router.push("/terms")}>
            Terms and Conditions
          </Text>{" "}
          *
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.checkboxContainer}
        onPress={() =>
          updateField("agreed_to_privacy", !formData.agreed_to_privacy)
        }
      >
        <View
          style={[
            styles.checkbox,
            formData.agreed_to_privacy && styles.checkboxChecked,
          ]}
        />
        <Text style={styles.checkboxLabel}>
          I agree to the{" "}
          <Text style={styles.linkText} onPress={() => router.push("/privacy")}>
            Privacy Policy
          </Text>{" "}
          *
        </Text>
      </TouchableOpacity>
      {role === "client" && (
        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() =>
            updateField("info_certified_true", !formData.info_certified_true)
          }
        >
          <View
            style={[
              styles.checkbox,
              formData.info_certified_true && styles.checkboxChecked,
            ]}
          />
          <Text style={styles.checkboxLabel}>
            I certify that all information provided is true. *
          </Text>
        </TouchableOpacity>
      )}
      {role === "designer" && (
        <>
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() =>
              updateField(
                "license_certified_valid",
                !formData.license_certified_valid,
              )
            }
          >
            <View
              style={[
                styles.checkbox,
                formData.license_certified_valid && styles.checkboxChecked,
              ]}
            />
            <Text style={styles.checkboxLabel}>
              I certify that my professional license is valid. *
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() =>
              updateField(
                "agreed_to_verification",
                !formData.agreed_to_verification,
              )
            }
          >
            <View
              style={[
                styles.checkbox,
                formData.agreed_to_verification && styles.checkboxChecked,
              ]}
            />
            <Text style={styles.checkboxLabel}>
              I agree to the verification process. *
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );

  return (
    <ImageBackground
      source={require("../assets/images/background.png")}
      style={styles.bg}
      resizeMode="cover"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <View style={styles.card}>
          {renderStepIndicator()}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.scrollView}
          >
            {isReRegister && (
              <View style={styles.reRegisterBanner}>
                <Ionicons name="information-circle" size={20} color="#F59E0B" />
                <Text style={styles.reRegisterText}>
                  Please update the information that was rejected and resubmit.
                </Text>
              </View>
            )}

            {step === 1 && renderPersonalInfoStep()}
            {step === 2 && renderContactAddressStep()}
            {step === 3 &&
              (role === "designer"
                ? renderProfessionalInfoStep()
                : renderIDVerificationStep())}
            {step === 4 &&
              (role === "designer"
                ? renderLicenseVerificationStep()
                : renderCreateAccountStep())}
            {step === 5 && renderIDVerificationStep()}
            {step === 6 && renderCreateAccountStep()}
          </ScrollView>
          <View style={styles.buttonRow}>
            {step > 1 && (
              <TouchableOpacity
                style={[styles.navButton, styles.prevButton]}
                onPress={prevStep}
                disabled={uploading}
              >
                <Text style={styles.prevButtonText}>Previous</Text>
              </TouchableOpacity>
            )}
            {step < (role === "client" ? 4 : 6) ? (
              <TouchableOpacity
                style={[styles.navButton, styles.nextButton]}
                onPress={nextStep}
                disabled={uploading}
              >
                <Text style={styles.nextButtonText}>Next</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.navButton, styles.submitButton]}
                onPress={handleRegister}
                disabled={isLoading || uploading}
              >
                {isLoading || uploading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  container: { flex: 1, justifyContent: "flex-end" },
  backBtn: { position: "absolute", top: 50, left: 20, zIndex: 10 },
  backText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  card: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    padding: 30,
    width: "100%",
    flex: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 10,
    marginTop: 100,
  },
  stepIndicator: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E0E0E0",
    marginHorizontal: 4,
  },
  stepDotActive: { backgroundColor: "#22B8B2" },
  scrollView: { flex: 1 },
  registerTitle: {
    fontSize: 30,
    fontWeight: "700",
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 15,
    textAlign: "center",
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
    marginTop: 10,
  },
  textAreaContainer: { marginBottom: 15 },
  textArea: {
    borderWidth: 1,
    borderColor: "#1F3A5F",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#111827",
    minHeight: 100,
    textAlignVertical: "top",
  },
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
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: "#1F3A5F",
    borderRadius: 4,
    marginRight: 10,
    marginTop: 2,
  },
  checkboxChecked: { backgroundColor: "#22B8B2", borderColor: "#22B8B2" },
  checkboxLabel: { fontSize: 12, color: "#6B7280", flex: 1, lineHeight: 18 },
  linkText: {
    color: "#22B8B2",
    textDecorationLine: "underline",
    fontFamily: "Inter-SemiBold",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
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
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
  },
  nextButton: { backgroundColor: "#22B8B2" },
  nextButtonText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  submitButton: { backgroundColor: "#1F3A5F" },
  submitButtonText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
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
  reRegisterBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    gap: 8,
  },
  reRegisterText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#92400E",
  },
});
