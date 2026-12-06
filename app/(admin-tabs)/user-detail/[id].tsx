import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  TouchableWithoutFeedback,
  Image,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AdminHeader from "../../../components/AdminHeader";
import AdminSideDrawer from "../../../components/AdminSideDrawer";
import api from "../../../utils/api";

export default function AdminUserDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Parse the user data passed from the previous screen
  const userData = params.userData
    ? JSON.parse(params.userData as string)
    : null;

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [rejectionModalVisible, setRejectionModalVisible] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Refresh data when screen comes into focus (in case admin goes back and forth)
  useFocusEffect(
    React.useCallback(() => {
      if (!userData) {
        // Fallback: if no data was passed, go back
        router.back();
      }
    }, [userData]),
  );

  if (!userData) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
        <AdminSideDrawer
          visible={drawerVisible}
          onClose={() => setDrawerVisible(false)}
        />
        <View style={styles.loadingContainer}>
          <Text>User data not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleVerificationAction = async (action: "verify" | "reject") => {
    if (action === "reject" && !rejectionReason.trim()) {
      Alert.alert("Error", "Please provide a reason for rejection.");
      return;
    }

    setIsProcessing(true);
    try {
      await api.post(`projects/admin/users/${userData.id}/verify/`, {
        action,
        reason: action === "reject" ? rejectionReason : "",
      });

      Alert.alert(
        "Success",
        `User ${action === "verify" ? "verified" : "rejected"} successfully.`,
      );

      // Navigate back to the users list, which will automatically refresh
      router.back();
    } catch (error) {
      Alert.alert("Error", "Failed to update user status.");
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "verified":
        return { bg: "#D1FAE5", text: "#059669", label: "Verified" };
      case "pending":
        return { bg: "#FEF3C7", text: "#D97706", label: "Pending" };
      case "rejected":
        return { bg: "#FEE2E2", text: "#DC2626", label: "Rejected" };
      case "suspended":
        return { bg: "#F3F4F6", text: "#6B7280", label: "Suspended" };
      default:
        return { bg: "#F3F4F6", text: "#6B7280", label: status };
    }
  };

  const badge = getStatusBadge(userData.status);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(admin-tabs)/users")}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Review User</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
          <View style={styles.userHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {userData.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{userData.name}</Text>
              <Text style={styles.userEmail}>{userData.email}</Text>
              <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.badgeText, { color: badge.text }]}>
                  {badge.label}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Personal Information</Text>
            <DetailRow label="Full Name" value={userData.name} />
            <DetailRow label="Date of Birth" value={userData.date_of_birth} />
            <DetailRow label="Sex" value={userData.sex} />
            <DetailRow label="Email" value={userData.email} />
            <DetailRow label="Phone" value={userData.phone} />
            <DetailRow
              label="Address"
              value={`${userData.street_address}, ${userData.barangay}, ${userData.city}, ${userData.province} ${userData.zip_code}`}
            />
          </View>

          {userData.role === "designer" && (
            <>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Professional Information
                </Text>
                <DetailRow label="Profession" value={userData.profession} />
                <DetailRow label="Company" value={userData.company} />
                <DetailRow
                  label="Years of Experience"
                  value={userData.years_of_experience}
                />
                <DetailRow
                  label="Professional Bio"
                  value={userData.professional_bio}
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>License Verification</Text>
                <DetailRow label="License Type" value={userData.license_type} />
                <DetailRow
                  label="License Number"
                  value={userData.prc_license_number}
                />
                <DetailRow
                  label="Expiration Date"
                  value={userData.license_expiration_date}
                />
                <ImagePreview
                  label="PRC License (Front)"
                  uri={userData.prc_license_front}
                />
                <ImagePreview
                  label="PRC License (Back)"
                  uri={userData.prc_license_back}
                />
                <ImagePreview
                  label="Certificate of Registration"
                  uri={userData.certificate_of_registration}
                />
              </View>
            </>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Government ID Verification</Text>
            <DetailRow label="ID Type" value={userData.gov_id_type} />
            <DetailRow label="ID Number" value={userData.gov_id_number} />
            <ImagePreview
              label="Government ID (Front)"
              uri={userData.gov_id_front}
            />
            <ImagePreview
              label="Government ID (Back)"
              uri={userData.gov_id_back}
            />
            <ImagePreview
              label="Selfie with ID"
              uri={userData.selfie_with_id}
            />
          </View>

          <View style={styles.actionArea}>
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.rejectBtn]}
                onPress={() => setRejectionModalVisible(true)}
              >
                <Text style={styles.actionBtnText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.verifyActionBtn]}
                onPress={() => handleVerificationAction("verify")}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.actionBtnText}>Verify</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Rejection Reason Modal */}
      <Modal
        visible={rejectionModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectionModalVisible(false)}
      >
        <TouchableWithoutFeedback
          onPress={() => setRejectionModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.rejectionModalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Reject User</Text>
                  <TouchableOpacity
                    onPress={() => setRejectionModalVisible(false)}
                  >
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.rejectionSubtitle}>
                  Please provide a reason for rejecting {userData.name}.
                </Text>

                <TextInput
                  style={styles.textArea}
                  placeholder="e.g., Invalid ID provided, blurry image..."
                  placeholderTextColor="#9CA3AF"
                  value={rejectionReason}
                  onChangeText={setRejectionReason}
                  multiline
                  numberOfLines={4}
                />

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: "#F3F4F6" }]}
                    onPress={() => setRejectionModalVisible(false)}
                  >
                    <Text style={[styles.actionBtnText, { color: "#6B7280" }]}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.rejectBtn]}
                    onPress={() => handleVerificationAction("reject")}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <ActivityIndicator color="#FFF" />
                    ) : (
                      <Text style={styles.actionBtnText}>Confirm Reject</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

// Reusable Components
const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value || "—"}</Text>
  </View>
);

const ImagePreview = ({ label, uri }: { label: string; uri: string }) => {
  if (!uri) return null;
  return (
    <View style={styles.imagePreviewContainer}>
      <Text style={styles.imagePreviewLabel}>{label}</Text>
      <Image source={{ uri }} style={styles.imagePreview} resizeMode="cover" />
    </View>
  );
};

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
  contentContainer: { padding: 20 },

  userHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#1F3A5F",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  avatarText: { fontSize: 24, fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  userInfo: { flex: 1 },
  userName: {
    fontSize: 20,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: 11, fontFamily: "Inter-SemiBold" },

  section: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginBottom: 16,
    textTransform: "uppercase",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    width: 120,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    flex: 1,
  },

  imagePreviewContainer: { marginBottom: 16 },
  imagePreviewLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
  },
  imagePreview: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
  },

  actionArea: { marginTop: 10, marginBottom: 40 },
  actionButtons: { flexDirection: "row", gap: 12, marginBottom: 12 },
  actionBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  verifyActionBtn: { backgroundColor: "#22B8B2" },
  rejectBtn: { backgroundColor: "#EF4444" },
  actionBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  rejectionModalContent: {
    backgroundColor: "#FFFFFF",
    margin: 20,
    borderRadius: 16,
    padding: 24,
    width: "90%",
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
  rejectionSubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 16,
  },
  textArea: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    minHeight: 80,
    textAlignVertical: "top",
    marginBottom: 12,
  },
});
