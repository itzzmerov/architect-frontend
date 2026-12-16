import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import StickyHeader from "../../components/StickyHeader";
import { useAuthStore } from "../../store/authStore";
import api from "../../utils/api";

export default function DesignerProfileScreen() {
  const router = useRouter();
  const { logout, user, uploadProfilePicture } = useAuthStore();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Feedback States
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [feedbackType, setFeedbackType] = useState<"bug" | "feedback">(
    "feedback",
  );
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackImages, setFeedbackImages] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/landing");
        },
      },
    ]);
  };

  const handleEditProfile = () => {
    router.push("/(designer-tabs)/edit-profile");
  };

  const handleChangePhoto = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert(
        "Permission Required",
        "Camera roll permission is required to change your profile photo!",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setUploadingPhoto(true);
      try {
        const response = await uploadProfilePicture(result.assets[0].uri);
        if (response.success) {
          Alert.alert("Success", "Profile photo updated successfully!");
        } else {
          Alert.alert("Error", "Failed to update profile photo.");
        }
      } catch (error) {
        console.error("Upload error:", error);
        Alert.alert("Error", "Failed to update profile photo.");
      } finally {
        setUploadingPhoto(false);
      }
    }
  };

  const handlePickFeedbackImages = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert("Permission Required", "Camera roll permission is required!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      setUploadingImages(true);
      const newUrls: string[] = [];

      for (const asset of result.assets) {
        try {
          const formData = new FormData();
          formData.append("document", {
            uri: asset.uri,
            type: asset.mimeType || "image/jpeg",
            name: asset.fileName || "image.jpg",
          } as any);
          formData.append("document_type", "feedback_image");

          const response = await api.post("auth/upload-document/", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });

          if (response.data.url) {
            newUrls.push(response.data.url);
          }
        } catch (error) {
          console.error("Failed to upload image:", error);
          Alert.alert("Error", "Failed to upload one or more images.");
        }
      }

      setFeedbackImages((prev) => [...prev, ...newUrls]);
      setUploadingImages(false);
    }
  };

  const removeFeedbackImage = (index: number) => {
    setFeedbackImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackMessage.trim()) {
      Alert.alert("Error", "Please enter a message.");
      return;
    }
    setSubmittingFeedback(true);
    try {
      await api.post("auth/feedback/", {
        feedback_type: feedbackType,
        message: feedbackMessage,
        images: feedbackImages,
      });
      Alert.alert(
        "Success",
        "Thank you for your feedback! The admin will review it.",
      );
      setFeedbackModalVisible(false);
      setFeedbackMessage("");
      setFeedbackImages([]);
    } catch (error) {
      console.error("Feedback error:", error);
      Alert.alert("Error", "Failed to send feedback. Please try again.");
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const formatAddress = () => {
    if (!user?.street_address) return "Not set";

    const parts = [
      user.street_address,
      user.barangay,
      user.city,
      user.province,
      user.region,
      user.zip_code,
    ].filter((part) => part && part.trim() !== "");

    return parts.length > 0 ? parts.join(", ") : "Not set";
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StickyHeader
        firstName={user?.first_name || "Designer"}
        role="Designer"
        profilePicture={user?.profile_picture}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <TouchableOpacity
            style={styles.logoutBtnTop}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={22} color="#EF4444" />
          </TouchableOpacity>

          <View style={styles.profileImageContainer}>
            {user?.profile_picture ? (
              <Image
                source={{ uri: user.profile_picture }}
                style={styles.profileImage}
              />
            ) : (
              <View style={styles.profileImagePlaceholder}>
                <Ionicons name="person" size={60} color="#FFFFFF" />
              </View>
            )}
            <TouchableOpacity
              style={styles.editImageBtn}
              onPress={handleChangePhoto}
              disabled={uploadingPhoto}
            >
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.userName}>
            {user?.first_name} {user?.last_name}
          </Text>
          <Text style={styles.userRole}>Designer</Text>
          {user?.profession && (
            <Text style={styles.userProfession}>{user.profession}</Text>
          )}
        </View>

        <View style={styles.infoSection}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Personal Information</Text>
            <TouchableOpacity
              style={styles.editProfileBtn}
              onPress={handleEditProfile}
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={16} color="#FFFFFF" />
              <Text style={styles.editProfileBtnText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoCard}>
            <InfoRow
              icon="person-outline"
              label="Full Name"
              value={`${user?.first_name || ""} ${user?.middle_name || ""} ${user?.last_name || ""} ${user?.suffix || ""}`
                .replace(/\s+/g, " ")
                .trim()}
            />
            <InfoRow
              icon="calendar-outline"
              label="Date of Birth"
              value={user?.date_of_birth || "Not set"}
            />
            <InfoRow
              icon="male-female-outline"
              label="Sex"
              value={
                user?.sex
                  ? user.sex.charAt(0).toUpperCase() + user.sex.slice(1)
                  : "Not set"
              }
            />
          </View>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Professional Information</Text>

          <View style={styles.infoCard}>
            <InfoRow
              icon="briefcase-outline"
              label="Profession"
              value={user?.profession || "Not set"}
            />
            <InfoRow
              icon="business-outline"
              label="Company/Firm"
              value={user?.company_name || "Not set"}
            />
            <InfoRow
              icon="time-outline"
              label="Years of Experience"
              value={
                user?.years_of_experience
                  ? `${user.years_of_experience} years`
                  : "Not set"
              }
            />
            {user?.professional_bio && (
              <InfoRow
                icon="document-text-outline"
                label="Professional Bio"
                value={user.professional_bio}
              />
            )}
          </View>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>License Information</Text>

          <View style={styles.infoCard}>
            <InfoRow
              icon="card-outline"
              label="License Type"
              value={user?.license_type || "Not set"}
            />
            <InfoRow
              icon="card-outline"
              label="PRC License Number"
              value={user?.prc_license_number || "Not set"}
            />
            <InfoRow
              icon="calendar-outline"
              label="Expiration Date"
              value={user?.license_expiration_date || "Not set"}
            />
          </View>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Contact Information</Text>

          <View style={styles.infoCard}>
            <InfoRow
              icon="mail-outline"
              label="Email Address"
              value={user?.email || "Not set"}
            />
            <InfoRow
              icon="call-outline"
              label="Phone Number"
              value={user?.phone_number || "Not set"}
            />
          </View>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Address</Text>

          <View style={styles.infoCard}>
            <InfoRow
              icon="location-outline"
              label="Full Address"
              value={formatAddress()}
            />
          </View>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Verification Status</Text>

          <View style={styles.infoCard}>
            <View style={styles.verificationRow}>
              <View style={styles.infoIconContainer}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color="#10B981"
                />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Account Status</Text>
                <Text style={[styles.infoValue, { color: "#10B981" }]}>
                  Verified Designer
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setFeedbackModalVisible(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="alert-circle-outline" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* 🔧 UPDATED: Modal with KeyboardAvoidingView and ScrollView to prevent keyboard overlay */}
      <Modal
        visible={feedbackModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFeedbackModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
        >
          <TouchableWithoutFeedback
            onPress={() => setFeedbackModalVisible(false)}
          >
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                <ScrollView
                  style={styles.modalScrollView}
                  contentContainerStyle={styles.modalContentContainer}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                      <Text style={styles.modalTitle}>Send Feedback</Text>
                      <TouchableOpacity
                        onPress={() => setFeedbackModalVisible(false)}
                      >
                        <Ionicons name="close" size={24} color="#6B7280" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.typeSelector}>
                      <TouchableOpacity
                        style={[
                          styles.typeBtn,
                          feedbackType === "bug" && styles.typeBtnActive,
                        ]}
                        onPress={() => setFeedbackType("bug")}
                      >
                        <Ionicons
                          name="bug-outline"
                          size={18}
                          color={feedbackType === "bug" ? "#FFFFFF" : "#6B7280"}
                        />
                        <Text
                          style={[
                            styles.typeBtnText,
                            feedbackType === "bug" && styles.typeBtnTextActive,
                          ]}
                        >
                          Bug Report
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.typeBtn,
                          feedbackType === "feedback" && styles.typeBtnActive,
                        ]}
                        onPress={() => setFeedbackType("feedback")}
                      >
                        <Ionicons
                          name="chatbubble-outline"
                          size={18}
                          color={
                            feedbackType === "feedback" ? "#FFFFFF" : "#6B7280"
                          }
                        />
                        <Text
                          style={[
                            styles.typeBtnText,
                            feedbackType === "feedback" &&
                              styles.typeBtnTextActive,
                          ]}
                        >
                          Feedback
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <TextInput
                      style={styles.feedbackInput}
                      placeholder="Describe the issue or share your thoughts..."
                      placeholderTextColor="#9CA3AF"
                      value={feedbackMessage}
                      onChangeText={setFeedbackMessage}
                      multiline
                      numberOfLines={6}
                      textAlignVertical="top"
                    />

                    {feedbackType === "bug" && (
                      <View style={styles.imageAttachmentSection}>
                        <Text style={styles.inputLabel}>
                          Attach Screenshots (Optional)
                        </Text>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          style={styles.imagePreviewScroll}
                        >
                          {feedbackImages.map((uri, index) => (
                            <View
                              key={index}
                              style={styles.attachedImageContainer}
                            >
                              <Image
                                source={{ uri }}
                                style={styles.attachedImage}
                              />
                              <TouchableOpacity
                                style={styles.removeImageBtn}
                                onPress={() => removeFeedbackImage(index)}
                              >
                                <Ionicons
                                  name="close-circle"
                                  size={20}
                                  color="#EF4444"
                                />
                              </TouchableOpacity>
                            </View>
                          ))}
                          <TouchableOpacity
                            style={styles.addImageButton}
                            onPress={handlePickFeedbackImages}
                            disabled={uploadingImages}
                          >
                            {uploadingImages ? (
                              <ActivityIndicator size="small" color="#22B8B2" />
                            ) : (
                              <Ionicons
                                name="add-circle-outline"
                                size={32}
                                color="#22B8B2"
                              />
                            )}
                          </TouchableOpacity>
                        </ScrollView>
                      </View>
                    )}

                    <TouchableOpacity
                      style={[
                        styles.submitFeedbackBtn,
                        submittingFeedback && styles.submitFeedbackBtnDisabled,
                      ]}
                      onPress={handleSubmitFeedback}
                      disabled={submittingFeedback || uploadingImages}
                    >
                      {submittingFeedback || uploadingImages ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.submitFeedbackBtnText}>Submit</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const InfoRow = ({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIconContainer}>
      <Ionicons name={icon} size={20} color="#22B8B2" />
    </View>
    <View style={styles.infoContent}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20, paddingTop: 20 },

  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    position: "relative",
  },
  logoutBtnTop: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  profileImageContainer: { position: "relative", marginBottom: 16 },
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
  editImageBtn: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1F3A5F",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  userName: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#1F3A5F",
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  userProfession: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 4,
  },

  infoSection: { marginBottom: 24 },
  sectionTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Montserrat-ExtraBold",
    color: "#1F3A5F",
    marginLeft: 4,
  },
  editProfileBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#22B8B2",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 6,
  },
  editProfileBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  verificationRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F0FDFA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  infoContent: { flex: 1 },
  infoLabel: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
  },

  fab: {
    position: "absolute",
    bottom: 30,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#b82222",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
  },

  // 🔧 UPDATED: Modal styles to support KeyboardAvoidingView
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalScrollView: {
    flex: 1,
  },
  modalContentContainer: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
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
  typeSelector: { flexDirection: "row", gap: 12, marginBottom: 16 },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    gap: 8,
  },
  typeBtnActive: { backgroundColor: "#1F3A5F" },
  typeBtnText: { fontSize: 14, fontFamily: "Inter-SemiBold", color: "#6B7280" },
  typeBtnTextActive: { color: "#FFFFFF" },
  feedbackInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    fontFamily: "Inter-Regular",
    color: "#111827",
    minHeight: 120,
    marginBottom: 20,
  },
  submitFeedbackBtn: {
    backgroundColor: "#22B8B2",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  submitFeedbackBtnDisabled: { backgroundColor: "#9CA3AF" },
  submitFeedbackBtnText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },

  imageAttachmentSection: { marginBottom: 20 },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
  },
  imagePreviewScroll: { flexDirection: "row", marginTop: 8 },
  attachedImageContainer: { position: "relative", marginRight: 12 },
  attachedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
  },
  removeImageBtn: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
  },
  addImageButton: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#22B8B2",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F0FDFA",
  },
});
