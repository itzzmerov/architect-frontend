import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
  StatusBar as RNStatusBar,
  Modal,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import api from "../../utils/api";
import websocketService from "../../utils/websocket";
import { formatBudget } from "../../utils/formatters";
import { useAuthStore } from "../../store/authStore";
import StickyHeader from "../../components/StickyHeader";

RNStatusBar.setBarStyle("dark-content");
RNStatusBar.setBackgroundColor("transparent");
RNStatusBar.setTranslucent(true);

const TABS = [
  { key: "my_projects", label: "My Projects" },
  { key: "available", label: "Available Requests" },
];

export default function DesignerProjectsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();

  const [activeTab, setActiveTab] = useState("my_projects");
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [availableCount, setAvailableCount] = useState(0);

  // 🔧 NEW: State for the 10-second auto-rotating carousel
  const [carouselIndex, setCarouselIndex] = useState(0);

  const [showProposalModal, setShowProposalModal] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(
    null,
  );
  const [proposalMessage, setProposalMessage] = useState("");
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // 🔧 NEW: 10-second interval to advance the carousel index
  useEffect(() => {
    const interval = setInterval(() => {
      setCarouselIndex((prev) => prev + 1);
    }, 10000); // 10 seconds
    return () => clearInterval(interval);
  }, []);

  // 🔧 NEW: Helper to safely parse cover_images (handles arrays or JSON strings)
  const getImages = (req: any) => {
    if (req.cover_images) {
      if (Array.isArray(req.cover_images)) return req.cover_images;
      if (typeof req.cover_images === "string") {
        try {
          const parsed = JSON.parse(req.cover_images);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
    }
    return req.cover_image ? [req.cover_image] : [];
  };

  const refreshData = useCallback(async () => {
    try {
      const url =
        activeTab === "available"
          ? "projects/designer/available-requests/"
          : "projects/designer/my-projects/";
      const response = await api.get(url);
      if (isMountedRef.current) setRequests(response.data);
    } catch (error) {
      if (isMountedRef.current)
        console.error("Error fetching projects:", error);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [activeTab]);

  useEffect(() => {
    let isMounted = true;
    const loadAvailableCount = async () => {
      try {
        const response = await api.get("projects/designer/available-requests/");
        if (isMounted) setAvailableCount(response.data.length);
      } catch (error) {
        if (isMounted) console.error("Error fetching available count:", error);
      }
    };
    loadAvailableCount();
    return () => {
      isMounted = false;
    };
  }, []);

  const refreshAvailableCount = useCallback(async () => {
    try {
      const response = await api.get("projects/designer/available-requests/");
      setAvailableCount(response.data.length);
    } catch (error) {
      console.error("Error fetching available count:", error);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const url =
          activeTab === "available"
            ? "projects/designer/available-requests/"
            : "projects/designer/my-projects/";
        const response = await api.get(url);
        if (isMounted) setRequests(response.data);
      } catch (error) {
        if (isMounted) console.error("Error fetching projects:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };
    loadData();
    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  useEffect(() => {
    const handleProjectUpdate = (payload: any) => {
      const project = payload.project || payload.data?.project || payload;
      if (project && project.id) {
        refreshData();
        refreshAvailableCount();
      }
    };

    websocketService.connect();
    websocketService.on("project_status_updated", handleProjectUpdate);

    return () => {
      websocketService.off("project_status_updated", handleProjectUpdate);
    };
  }, [refreshData, refreshAvailableCount]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refreshData();
    refreshAvailableCount();
  }, [refreshData, refreshAvailableCount]);

  const getStatusText = (status: string, hasMyProposal: boolean) => {
    switch (status) {
      case "waiting":
        return "Waiting for Proposals";
      case "pending_requests":
        return hasMyProposal
          ? "Proposal Sent (Waiting Approval)"
          : "Waiting for Proposals";
      case "in_progress":
        return "In Progress";
      case "design_approval_waiting":
      case "design_reuploaded":
        return "Design Approval Waiting";
      case "revision_requested":
        return "Revision Requested";
      case "completed":
        return "Completed";
      case "cancelled":
        return "Cancelled";
      case "cancellation_approval_waiting":
        return "Cancellation Approval Waiting";
      case "purchased":
        return "Purchased";
      default:
        return status.replace(/_/g, " ");
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "waiting":
        return { bg: "#DBEAFE", text: "#2563EB" };
      case "pending_requests":
        return { bg: "#fedbf5", text: "#eb259f" };
      case "in_progress":
        return { bg: "#E0E7FF", text: "#4F46E5" };
      case "design_approval_waiting":
      case "design_reuploaded":
      case "completed":
        return { bg: "#D1FAE5", text: "#059669" };
      case "revision_requested":
        return { bg: "#FEF3C7", text: "#D97706" };
      case "cancelled":
      case "cancellation_approval_waiting":
        return { bg: "#FEE2E2", text: "#DC2626" };
      case "purchased":
        return { bg: "#F3F4F6", text: "#6B7280" };
      default:
        return { bg: "#F3F4F6", text: "#6B7280" };
    }
  };

  const openProposalModal = (requestId: number) => {
    setSelectedRequestId(requestId);
    setProposalMessage(
      "I am interested in this project and would love to work on it. I have reviewed the requirements and am ready to start.",
    );
    setShowProposalModal(true);
  };

  const submitProposal = async () => {
    if (!selectedRequestId) return;
    setIsSubmittingProposal(true);
    try {
      await api.post(
        `projects/designer/requests/${selectedRequestId}/propose/`,
        { proposal: proposalMessage },
      );
      Alert.alert("Success", "Proposal sent! Waiting for client approval.");
      setShowProposalModal(false);
      setProposalMessage("");
      refreshData();
      refreshAvailableCount();
    } catch (error) {
      Alert.alert("Error", "Failed to send proposal.");
    } finally {
      setIsSubmittingProposal(false);
    }
  };

  const handleChatClient = async (request: any) => {
    if (request?.client) {
      try {
        // 🔧 UPDATED: Safely get the first cover image
        const images = getImages(request);
        const sharePayload = {
          id: request.id,
          title: request.project_title,
          cover_image: images.length > 0 ? images[0] : undefined,
          house_type: request.house_type?.replace("_", " "),
          floor_area: request.floor_area,
          location_address: request.location_address,
          budget_min: request.budget_min,
          budget_max: request.budget_max,
        };
        const messageString = `SHARE_PROJECT:${JSON.stringify(sharePayload)}`;

        await api.post("projects/chat/send/", {
          receiver_id: parseInt(request.client.toString()),
          content: messageString,
        });

        router.push({
          pathname: "/(designer-tabs)/chat/[userId]",
          params: {
            userId: request.client.toString(),
            userName: request.client_name || "Client",
          },
        });
      } catch (error) {
        console.error("Failed to send project info to chat:", error);
        Alert.alert("Error", "Failed to send project info to chat.");
      }
    } else {
      Alert.alert("Error", "No client assigned to this project.");
    }
  };

  const handleShareProject = async (request: any) => {
    try {
      // 🔧 UPDATED: Safely get the first cover image
      const images = getImages(request);
      const sharePayload = {
        id: request.id,
        title: request.project_title,
        cover_image: images.length > 0 ? images[0] : undefined,
        house_type: request.house_type?.replace("_", " "),
        floor_area: request.floor_area,
        location_address: request.location_address,
        budget_min: request.budget_min,
        budget_max: request.budget_max,
      };
      const messageString = `SHARE_PROJECT:${JSON.stringify(sharePayload)}`;
      await Clipboard.setStringAsync(messageString);
      Alert.alert(
        "Link Copied",
        "Project details copied to clipboard! Paste it in the chat to share.",
      );
    } catch (error) {
      Alert.alert("Error", "Failed to copy link.");
    }
  };

  if (loading && requests.length === 0) {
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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.headerSection}>
          <Text style={styles.headerTitle}>Projects</Text>
          <Text style={styles.headerSubtitle}>
            {requests.length} {requests.length === 1 ? "project" : "projects"}{" "}
            {activeTab === "available" ? "available" : "assigned to you"}
          </Text>
        </View>

        <View style={styles.filterSection}>
          <View style={styles.tabContainer}>
            {TABS.map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tabChip,
                  activeTab === tab.key && styles.tabChipActive,
                ]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text
                  style={[
                    styles.tabChipText,
                    activeTab === tab.key && styles.tabChipTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
                {tab.key === "available" && availableCount > 0 && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>
                      {availableCount > 99 ? "99+" : availableCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.contentSection}>
          {requests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="folder-open-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>
                {activeTab === "available"
                  ? "No available requests"
                  : "No projects yet"}
              </Text>
              <Text style={styles.emptySubtitle}>
                {activeTab === "available"
                  ? "Check back later for new design requests."
                  : "Send a proposal to a request from the 'Available Requests' tab to get started."}
              </Text>
            </View>
          ) : (
            requests.map((request) => {
              const statusStyle = getStatusStyle(request.status);
              const isAvailable =
                activeTab === "available" &&
                (request.status === "waiting" ||
                  (request.status === "pending_requests" &&
                    !request.has_my_proposal));

              // 🔧 UPDATED: Get images and calculate current carousel image
              const images = getImages(request);
              const currentImage =
                images.length > 0
                  ? images[carouselIndex % images.length]
                  : null;

              return (
                <View key={request.id} style={styles.requestCard}>
                  <TouchableOpacity
                    style={styles.cardTouchable}
                    onPress={() =>
                      router.push({
                        pathname: "/(designer-tabs)/request-detail/[id]",
                        params: { id: request.id.toString() },
                      })
                    }
                    activeOpacity={0.8}
                  >
                    <View style={styles.cardImageContainer}>
                      {currentImage ? (
                        <Image
                          source={{ uri: currentImage }}
                          style={styles.cardImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.cardImagePlaceholder}>
                          <Ionicons
                            name="home-outline"
                            size={40}
                            color="#D1D5DB"
                          />
                        </View>
                      )}
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusStyle.bg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: statusStyle.text },
                          ]}
                        >
                          {getStatusText(
                            request.status,
                            request.has_my_proposal,
                          )}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardContent}>
                      <View style={styles.cardTitleRow}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {request.project_title}
                        </Text>
                        {isAvailable && (
                          <TouchableOpacity
                            style={styles.shareBtn}
                            onPress={() => handleShareProject(request)}
                            activeOpacity={0.6}
                          >
                            <Ionicons
                              name="share-social-outline"
                              size={20}
                              color="#6B7280"
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                      <View style={styles.cardMeta}>
                        <Ionicons
                          name="person-outline"
                          size={14}
                          color="#6B7280"
                        />
                        <Text style={styles.cardMetaText}>
                          Client: {request.client_name}
                        </Text>
                      </View>
                      <View style={styles.cardMeta}>
                        <Ionicons
                          name="resize-outline"
                          size={14}
                          color="#6B7280"
                        />
                        <Text style={styles.cardMetaText}>
                          {request.house_type?.replace("_", " ")} •{" "}
                          {request.floor_area} sqm
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.cardActions}>
                    {request.client && (
                      <TouchableOpacity
                        style={styles.cardChatBtn}
                        onPress={() => handleChatClient(request)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name="chatbubble-outline"
                          size={18}
                          color="#1F3A5F"
                        />
                        <Text style={styles.cardChatBtnText}>Chat Client</Text>
                      </TouchableOpacity>
                    )}

                    {isAvailable && (
                      <TouchableOpacity
                        style={[
                          styles.cardAcceptBtn,
                          isSubmittingProposal && styles.btnDisabled,
                        ]}
                        onPress={() => openProposalModal(request.id)}
                        disabled={isSubmittingProposal}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name="paper-plane-outline"
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.cardAcceptBtnText}>
                          Send Proposal
                        </Text>
                      </TouchableOpacity>
                    )}

                    {(request.status === "in_progress" ||
                      request.status === "revision_requested") && (
                      <TouchableOpacity
                        style={styles.cardUploadBtn}
                        onPress={() =>
                          router.push({
                            pathname: "/(designer-tabs)/request-detail/[id]",
                            params: { id: request.id.toString() },
                          })
                        }
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name="cloud-upload-outline"
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.cardUploadBtnText}>
                          {request.design_file
                            ? "Re-upload File"
                            : "Upload Design"}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {[
                      "design_approval_waiting",
                      "design_reuploaded",
                      "completed",
                    ].includes(request.status) &&
                      request.design_file && (
                        <TouchableOpacity
                          style={styles.cardViewArBtn}
                          onPress={() => {
                            router.push({
                              pathname: "/(designer-tabs)/view-ar",
                              params: {
                                modelUrl: request.design_file,
                                projectTitle: request.project_title,
                              },
                            });
                          }}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="cube" size={18} color="#FFFFFF" />
                          <Text style={styles.cardViewArBtnText}>View AR</Text>
                        </TouchableOpacity>
                      )}
                  </View>
                </View>
              );
            })
          )}
        </View>
        <View style={{ height: 120 }} />
      </ScrollView>

      <Modal
        visible={showProposalModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProposalModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Send Proposal</Text>
              <TouchableOpacity onPress={() => setShowProposalModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDescription}>
              Write a brief message to the client explaining why you are the
              best fit for this project.
            </Text>
            <TextInput
              style={styles.proposalInput}
              placeholder="e.g., I have 5 years of experience with this house type..."
              placeholderTextColor="#9CA3AF"
              value={proposalMessage}
              onChangeText={setProposalMessage}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[
                styles.submitProposalBtn,
                isSubmittingProposal && styles.btnDisabled,
              ]}
              onPress={submitProposal}
              disabled={isSubmittingProposal || !proposalMessage.trim()}
            >
              {isSubmittingProposal ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="paper-plane" size={18} color="#FFFFFF" />
                  <Text style={styles.submitProposalBtnText}>
                    Send Proposal
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  scrollView: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  headerSection: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
  },
  filterSection: { marginBottom: 16 },
  tabContainer: { flexDirection: "row", paddingHorizontal: 20, gap: 10 },
  tabChip: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  tabChipActive: { backgroundColor: "#22B8B2", borderColor: "#22B8B2" },
  tabChipText: { fontSize: 13, fontFamily: "Inter-SemiBold", color: "#6B7280" },
  tabChipTextActive: { color: "#FFFFFF" },
  tabBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#EF4444",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  tabBadgeText: {
    fontSize: 10,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  contentSection: { paddingHorizontal: 20 },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    textAlign: "center",
    paddingHorizontal: 40,
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTouchable: {},
  cardImageContainer: {
    height: 160,
    position: "relative",
    backgroundColor: "#F3F4F6",
  },
  cardImage: { width: "100%", height: "100%" },
  cardImagePlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  statusBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontFamily: "Inter-SemiBold",
    textTransform: "capitalize",
  },
  cardContent: { padding: 16 },
  cardTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    flex: 1,
    marginRight: 12,
  },
  shareBtn: { padding: 4 },
  cardMeta: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  cardMetaText: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginLeft: 6,
  },
  cardActions: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  cardChatBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#F8F9FB",
    borderWidth: 1,
    borderColor: "#1F3A5F",
  },
  cardChatBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginLeft: 6,
  },
  cardAcceptBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#22B8B2",
  },
  cardAcceptBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
    marginLeft: 6,
  },
  cardUploadBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#22B8B2",
  },
  cardUploadBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
    marginLeft: 6,
  },
  cardViewArBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#22B8B2",
  },
  cardViewArBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
    marginLeft: 6,
  },
  btnDisabled: { opacity: 0.6 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  modalDescription: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 16,
    lineHeight: 20,
  },
  proposalInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    minHeight: 120,
    marginBottom: 20,
    textAlignVertical: "top",
    backgroundColor: "#F9FAFB",
  },
  submitProposalBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
    gap: 8,
  },
  submitProposalBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
