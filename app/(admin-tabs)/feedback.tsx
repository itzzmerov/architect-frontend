import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AdminHeader from "../../components/AdminHeader";
import AdminSideDrawer from "../../components/AdminSideDrawer";
import api from "../../utils/api";

interface FeedbackItem {
  id: number;
  user: number;
  user_name: string;
  feedback_type: "bug" | "feedback";
  message: string;
  images: string[];
  created_at: string;
  is_resolved: boolean;
}

export default function AdminFeedbackScreen() {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(
    null,
  );
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    setLoading(true);
    try {
      const res = await api.get("auth/admin/feedback/");
      setFeedbacks(res.data);
    } catch (error) {
      console.error("Failed to fetch feedbacks:", error);
      Alert.alert("Error", "Failed to load feedbacks.");
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async () => {
    if (!selectedFeedback) return;
    setResolving(true);
    try {
      await api.post(`auth/admin/feedback/${selectedFeedback.id}/resolve/`);
      Alert.alert("Success", "Bug report marked as resolved.");
      setSelectedFeedback({ ...selectedFeedback, is_resolved: true });
      fetchFeedbacks();
    } catch (error) {
      console.error("Failed to resolve feedback:", error);
      Alert.alert("Error", "Failed to resolve feedback.");
    } finally {
      setResolving(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
      <AdminSideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <View style={styles.contentContainer}>
        <Text style={styles.pageTitle}>Feedback & Reports</Text>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#22B8B2" />
          </View>
        ) : feedbacks.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubble-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>No feedbacks or reports yet.</Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {feedbacks.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.feedbackCard}
                onPress={() => setSelectedFeedback(item)}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <View
                    style={[
                      styles.typeBadge,
                      item.feedback_type === "bug"
                        ? styles.bugBadge
                        : styles.feedbackBadge,
                    ]}
                  >
                    <Ionicons
                      name={item.feedback_type === "bug" ? "bug" : "chatbubble"}
                      size={14}
                      color={
                        item.feedback_type === "bug" ? "#DC2626" : "#22B8B2"
                      }
                    />
                    <Text
                      style={[
                        styles.typeText,
                        item.feedback_type === "bug"
                          ? styles.bugText
                          : styles.feedbackText,
                      ]}
                    >
                      {item.feedback_type === "bug" ? "Bug Report" : "Feedback"}
                    </Text>
                  </View>

                  {item.feedback_type === "bug" && (
                    <View
                      style={[
                        styles.statusBadge,
                        item.is_resolved
                          ? styles.statusResolved
                          : styles.statusPending,
                      ]}
                    >
                      <Ionicons
                        name={
                          item.is_resolved ? "checkmark-circle" : "time-outline"
                        }
                        size={14}
                        color={item.is_resolved ? "#10B981" : "#D97706"}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          item.is_resolved
                            ? styles.textResolved
                            : styles.textPending,
                        ]}
                      >
                        {item.is_resolved ? "Resolved" : "Pending"}
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={styles.messagePreview} numberOfLines={2}>
                  {item.message}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.userName}>{item.user_name}</Text>
                  <Text style={styles.dateText}>
                    {formatDate(item.created_at)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Feedback Detail Modal */}
      <Modal
        visible={!!selectedFeedback}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedFeedback(null)}
      >
        <TouchableWithoutFeedback onPress={() => setSelectedFeedback(null)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>
                    {selectedFeedback?.feedback_type === "bug"
                      ? "Bug Report Details"
                      : "Feedback Details"}
                  </Text>
                  <TouchableOpacity onPress={() => setSelectedFeedback(null)}>
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.modalScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {selectedFeedback && (
                    <>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>From:</Text>
                        <Text style={styles.detailValue}>
                          {selectedFeedback.user_name}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Date:</Text>
                        <Text style={styles.detailValue}>
                          {formatDate(selectedFeedback.created_at)}
                        </Text>
                      </View>

                      <View style={styles.messageBox}>
                        <Text style={styles.messageLabel}>Message:</Text>
                        <Text style={styles.messageText}>
                          {selectedFeedback.message}
                        </Text>
                      </View>

                      {/* 🔧 NEW: Display attached images for bug reports */}
                      {selectedFeedback.feedback_type === "bug" &&
                        selectedFeedback.images &&
                        selectedFeedback.images.length > 0 && (
                          <View style={styles.imageBox}>
                            <Text style={styles.messageLabel}>
                              Attached Screenshots:
                            </Text>
                            <ScrollView
                              horizontal
                              showsHorizontalScrollIndicator={false}
                              style={styles.modalImageScroll}
                            >
                              {selectedFeedback.images.map(
                                (imgUrl: string, index: number) => (
                                  <Image
                                    key={index}
                                    source={{ uri: imgUrl }}
                                    style={styles.modalImage}
                                    resizeMode="cover"
                                  />
                                ),
                              )}
                            </ScrollView>
                          </View>
                        )}
                    </>
                  )}
                </ScrollView>

                {/* Resolve Button ONLY for Bug Reports that are not yet resolved */}
                {selectedFeedback?.feedback_type === "bug" &&
                  !selectedFeedback?.is_resolved && (
                    <TouchableOpacity
                      style={[
                        styles.resolveBtn,
                        resolving && styles.resolveBtnDisabled,
                      ]}
                      onPress={handleResolve}
                      disabled={resolving}
                    >
                      {resolving ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <>
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color="#FFFFFF"
                          />
                          <Text style={styles.resolveBtnText}>
                            Mark as Resolved
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  contentContainer: { flex: 1, padding: 20 },
  pageTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 20,
  },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyText: {
    fontSize: 16,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 16,
  },

  feedbackCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  bugBadge: { backgroundColor: "#FEE2E2" },
  feedbackBadge: { backgroundColor: "#F0FDFA" },
  typeText: { fontSize: 12, fontFamily: "Inter-SemiBold" },
  bugText: { color: "#DC2626" },
  feedbackText: { color: "#22B8B2" },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusResolved: { backgroundColor: "#D1FAE5" },
  statusPending: { backgroundColor: "#FEF3C7" },
  statusText: { fontSize: 11, fontFamily: "Inter-SemiBold" },
  textResolved: { color: "#059669" },
  textPending: { color: "#D97706" },

  messagePreview: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 12,
  },
  userName: { fontSize: 13, fontFamily: "Inter-SemiBold", color: "#1F3A5F" },
  dateText: { fontSize: 12, fontFamily: "Inter-Regular", color: "#9CA3AF" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    width: "100%",
    maxHeight: "80%",
    borderRadius: 16,
    padding: 24,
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
    flex: 1,
  },
  modalScroll: { marginBottom: 20 },
  detailRow: { flexDirection: "row", marginBottom: 12 },
  detailLabel: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
    width: 80,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    flex: 1,
  },
  messageBox: {
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  messageLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
    marginBottom: 8,
  },
  messageText: {
    fontSize: 15,
    fontFamily: "Inter-Regular",
    color: "#111827",
    lineHeight: 22,
  },

  // 🔧 NEW: Image Preview Styles for Modal
  imageBox: { marginTop: 16 },
  modalImageScroll: { flexDirection: "row", marginTop: 8 },
  modalImage: {
    width: 120,
    height: 120,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "#F3F4F6",
  },

  resolveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#10B981",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    marginTop: 10,
  },
  resolveBtnDisabled: { backgroundColor: "#9CA3AF" },
  resolveBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
