import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  StatusBar as RNStatusBar,
  Alert,
  Modal,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../../utils/api";
import websocketService from "../../utils/websocket";
import { useAuthStore } from "../../store/authStore";
import StickyHeader from "../../components/StickyHeader";
import { formatBudget } from "../../utils/formatters";

RNStatusBar.setBarStyle("dark-content");
RNStatusBar.setBackgroundColor("transparent");
RNStatusBar.setTranslucent(true);

const MAIN_TABS = [
  { key: "requests", label: "Project Requests" },
  { key: "purchased", label: "Purchased Designs" },
];

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "waiting", label: "Waiting" },
  { key: "pending_requests", label: "Proposals Received" },
  { key: "in_progress", label: "In Progress" },
  { key: "design_uploaded", label: "Design Uploaded" },
  { key: "design_approval_waiting", label: "Approval Waiting" },
  { key: "revision_requested", label: "Revision Requested" },
  { key: "design_reuploaded", label: "Design Reuploaded" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "cancellation_approval_waiting", label: "Cancel Approval" },
  { key: "purchased", label: "Purchased" },
];

export default function ProjectsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();

  const [activeMainTab, setActiveMainTab] = useState("requests");
  const [activeFilter, setActiveFilter] = useState("all");
  const [requests, setRequests] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [carouselIndex, setCarouselIndex] = useState(0);

  const [showProposalsModal, setShowProposalsModal] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(
    null,
  );
  const [proposals, setProposals] = useState<any[]>([]);
  const [loadingProposals, setLoadingProposals] = useState(false);
  const [approvingProposalId, setApprovingProposalId] = useState<number | null>(
    null,
  );

  const [isApproving, setIsApproving] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [selectedCancelId, setSelectedCancelId] = useState<number | null>(null);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCarouselIndex((prev) => prev + 1);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const getImages = (item: any) => {
    if (item.cover_images) {
      if (Array.isArray(item.cover_images)) return item.cover_images;
      if (typeof item.cover_images === "string") {
        try {
          const parsed = JSON.parse(item.cover_images);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
    }
    return item.cover_image ? [item.cover_image] : [];
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeMainTab === "purchased") {
        const res = await api.get("projects/client/approved-purchases/");
        setPurchases(res.data);
      } else {
        let url = "projects/client/requests/";
        if (activeFilter !== "all") {
          url += `?status=${activeFilter}`;
        }
        const response = await api.get(url);
        setRequests(response.data);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [activeMainTab, activeFilter]),
  );

  useFocusEffect(
    useCallback(() => {
      const handleProjectUpdate = (payload: any) => {
        const project = payload.project || payload.data?.project || payload;
        if (project && project.id) {
          fetchData();
        }
      };

      websocketService.connect();
      websocketService.on("project_status_updated", handleProjectUpdate);

      return () => {
        websocketService.off("project_status_updated", handleProjectUpdate);
      };
    }, [activeMainTab, activeFilter]),
  );

  const handleMainTabChange = (tab: string) => {
    setActiveMainTab(tab);
    setActiveFilter("all");
  };

  const handleFilterChange = (filter: string) => {
    setActiveFilter(filter);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [activeMainTab, activeFilter]);

  const handleHideRequest = async (requestId: number) => {
    Alert.alert(
      "Hide Request",
      "Are you sure you want to hide this request from designers? It will no longer be visible in the 'Available Requests' tab.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Hide",
          style: "destructive",
          onPress: async () => {
            try {
              await api.patch(`projects/client/requests/${requestId}/`, {
                is_hidden: true,
              });
              Alert.alert("Success", "Request hidden successfully.");
              fetchData();
            } catch (error) {
              console.error("Error hiding request:", error);
              Alert.alert("Error", "Failed to hide request. Please try again.");
            }
          },
        },
      ],
    );
  };

  const handleUnhideRequest = async (requestId: number) => {
    Alert.alert(
      "Unhide Request",
      "Are you sure you want to unhide this request? It will become visible to designers again in the 'Available Requests' tab.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unhide",
          onPress: async () => {
            try {
              await api.patch(`projects/client/requests/${requestId}/`, {
                is_hidden: false,
              });
              Alert.alert("Success", "Request is now visible to designers.");
              fetchData();
            } catch (error) {
              console.error("Error unhiding request:", error);
              Alert.alert(
                "Error",
                "Failed to unhide request. Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "waiting":
        return "Waiting for Proposals";
      case "pending_requests":
        return "Proposals Received";
      case "waiting_approval":
        return "Proposal Sent (Waiting Approval)";
      case "in_progress":
        return "In Progress";
      case "design_uploaded":
        return "Design Uploaded";
      case "design_approval_waiting":
        return "Design Approval Waiting";
      case "revision_requested":
        return "Revision Requested";
      case "design_reuploaded":
        return "Design Reuploaded";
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
        return { bg: "#FEF3C7", text: "#D97706" };
      case "pending_requests":
        return { bg: "#DBEAFE", text: "#2563EB" };
      case "in_progress":
        return { bg: "#E0E7FF", text: "#4F46E5" };
      case "design_uploaded":
      case "design_approval_waiting":
      case "revision_requested":
      case "design_reuploaded":
      case "completed":
        return { bg: "#D1FAE5", text: "#059669" };
      case "cancelled":
      case "cancellation_approval_waiting":
        return { bg: "#FEE2E2", text: "#DC2626" };
      case "purchased":
        return { bg: "#F3F4F6", text: "#6B7280" };
      default:
        return { bg: "#F3F4F6", text: "#6B7280" };
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleChatDesigner = (designerId: number, designerName: string) => {
    if (designerId) {
      router.push({
        pathname: "/(client-tabs)/chat/[userId]",
        params: { userId: designerId.toString(), userName: designerName },
      });
    } else {
      Alert.alert("Error", "No designer assigned to this project.");
    }
  };

  const handleCreateProject = (purchase: any) => {
    const firstTerrain =
      purchase.terrain_types && purchase.terrain_types.length > 0
        ? purchase.terrain_types[0]
        : "";

    const images = getImages(purchase);

    router.push({
      pathname: "/(client-tabs)/create-request",
      params: {
        fromPurchase: "true",
        purchaseId: purchase.id.toString(),
        designTitle: purchase.design_title,
        houseType: purchase.house_type_display || purchase.house_type || "",
        numStoreys: purchase.num_storeys?.toString() || "1",
        numRooms: purchase.num_rooms?.toString() || "1",
        floorArea: purchase.floor_area?.toString() || "",
        designStyle:
          purchase.design_style_display || purchase.design_style || "",
        budgetMin: purchase.budget_min?.toString() || "",
        budgetMax: purchase.budget_max?.toString() || "",
        coverImage: images.length > 0 ? images[0] : "",
        lotClassification:
          purchase.lot_classification_display ||
          purchase.lot_classification ||
          "",
        terrainType: firstTerrain,
        zoningType: purchase.zoning_type_display || purchase.zoning_type || "",
      },
    });
  };

  const fetchProposals = async (requestId: number) => {
    setLoadingProposals(true);
    try {
      const res = await api.get(
        `projects/client/requests/${requestId}/proposals/`,
      );
      setProposals(res.data);
      setSelectedRequestId(requestId);
      setShowProposalsModal(true);
    } catch (error) {
      console.error("Error fetching proposals:", error);
      Alert.alert("Error", "Failed to load proposals.");
    } finally {
      setLoadingProposals(false);
    }
  };

  const handleApproveProposal = async (
    proposalId: number,
    requestId: number,
  ) => {
    setApprovingProposalId(proposalId);
    try {
      await api.post(
        `projects/client/requests/${requestId}/proposals/${proposalId}/approve/`,
      );
      Alert.alert(
        "Success",
        "Designer approved! The project is now in progress.",
      );
      setShowProposalsModal(false);
      fetchData();
    } catch (error) {
      Alert.alert("Error", "Failed to approve designer.");
    } finally {
      setApprovingProposalId(null);
    }
  };

  const handleApproveCancellation = async (requestId: number) => {
    setIsApproving(true);
    try {
      await api.post(`projects/projects/${requestId}/approve-cancellation/`);
      Alert.alert("Success", "Cancellation approved.");
      fetchData();
    } catch (error) {
      Alert.alert("Error", "Failed to approve cancellation.");
    } finally {
      setIsApproving(false);
    }
  };

  const handleReopenRequest = async (requestId: number) => {
    setIsApproving(true);
    try {
      await api.post(`projects/client/requests/${requestId}/reopen/`);
      Alert.alert(
        "Success",
        "Request reopened and is now visible to designers.",
      );
      fetchData();
    } catch (error) {
      Alert.alert("Error", "Failed to reopen request.");
    } finally {
      setIsApproving(false);
    }
  };

  const handleRequestCancellation = async () => {
    if (!selectedCancelId) return;
    if (!cancelReason.trim()) {
      Alert.alert("Error", "Please provide a reason for cancellation.");
      return;
    }
    setIsApproving(true);
    try {
      await api.post(`projects/projects/${selectedCancelId}/cancel/`, {
        reason: cancelReason.trim(),
      });
      Alert.alert(
        "Success",
        "Cancellation requested. Waiting for designer's approval.",
      );
      setShowCancelModal(false);
      setCancelReason("");
      setSelectedCancelId(null);
      fetchData();
    } catch (error) {
      console.error("Cancel error:", error);
      Alert.alert("Error", "Failed to request cancellation.");
    } finally {
      setIsApproving(false);
    }
  };

  if (
    loading &&
    (activeMainTab === "purchased"
      ? purchases.length === 0
      : requests.length === 0)
  ) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <StickyHeader
          firstName={user?.first_name || "User"}
          role="Client"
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
        firstName={user?.first_name || "User"}
        role="Client"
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
          <Text style={styles.headerTitle}>My Projects</Text>
        </View>

        <View style={styles.mainTabContainer}>
          {MAIN_TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.mainTab,
                activeMainTab === tab.key && styles.mainTabActive,
              ]}
              onPress={() => handleMainTabChange(tab.key)}
            >
              <Text
                style={[
                  styles.mainTabText,
                  activeMainTab === tab.key && styles.mainTabTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeMainTab === "requests" && (
          <View style={styles.filterSection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterContent}
            >
              {STATUS_FILTERS.map((filter) => (
                <TouchableOpacity
                  key={filter.key}
                  style={[
                    styles.filterChip,
                    activeFilter === filter.key && styles.filterChipActive,
                  ]}
                  onPress={() => handleFilterChange(filter.key)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      activeFilter === filter.key &&
                        styles.filterChipTextActive,
                    ]}
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.contentSection}>
          {activeMainTab === "purchased" ? (
            purchases.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="cart-outline" size={64} color="#D1D5DB" />
                <Text style={styles.emptyTitle}>No approved purchases yet</Text>
                <Text style={styles.emptySubtitle}>
                  Browse the Design Catalog to request a pre-made design.
                </Text>
                <TouchableOpacity
                  style={styles.browseBtn}
                  onPress={() => router.push("/(client-tabs)/designs")}
                >
                  <Text style={styles.browseBtnText}>Browse Catalog</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.purchasesGrid}>
                {purchases.map((purchase) => {
                  const images = getImages(purchase);
                  const currentImage = images.length > 0 ? images[0] : null;

                  return (
                    <View key={purchase.id} style={styles.purchaseCard}>
                      <View style={styles.purchaseImageContainer}>
                        {currentImage ? (
                          <Image
                            source={{ uri: currentImage }}
                            style={styles.purchaseImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.purchaseImagePlaceholder}>
                            <Ionicons
                              name="home-outline"
                              size={32}
                              color="#D1D5DB"
                            />
                          </View>
                        )}
                        <View style={styles.approvedBadge}>
                          <Ionicons
                            name="checkmark-circle"
                            size={14}
                            color="#059669"
                          />
                          <Text style={styles.approvedBadgeText}>Approved</Text>
                        </View>
                      </View>
                      <View style={styles.purchaseContent}>
                        <Text style={styles.purchaseTitle} numberOfLines={2}>
                          {purchase.design_title}
                        </Text>
                        <View style={styles.purchaseMeta}>
                          <Ionicons
                            name="person-outline"
                            size={12}
                            color="#6B7280"
                          />
                          <Text style={styles.purchaseMetaText}>
                            {purchase.designer_name || "Designer"}
                          </Text>
                        </View>
                        <View style={styles.purchaseMeta}>
                          <Ionicons
                            name="home-outline"
                            size={12}
                            color="#6B7280"
                          />
                          <Text style={styles.purchaseMetaText}>
                            {purchase.house_type_display || "House"}
                          </Text>
                        </View>
                        <View style={styles.purchaseMeta}>
                          <Ionicons
                            name="resize-outline"
                            size={12}
                            color="#6B7280"
                          />
                          <Text style={styles.purchaseMetaText}>
                            {purchase.num_rooms || 1}R •{" "}
                            {purchase.lot_area_min || 0}-
                            {purchase.lot_area_max || 0}m²
                          </Text>
                        </View>
                        {purchase.price_offered && (
                          <View style={styles.priceOfferedBadge}>
                            <Ionicons
                              name="cash-outline"
                              size={12}
                              color="#059669"
                            />
                            <Text style={styles.priceOfferedText}>
                              Offered: ₱{formatBudget(purchase.price_offered)}
                            </Text>
                          </View>
                        )}
                        {purchase.message ? (
                          <Text style={styles.purchaseNotes} numberOfLines={2}>
                            {purchase.message}
                          </Text>
                        ) : (
                          <Text style={styles.purchaseNotes}>
                            No additional notes.
                          </Text>
                        )}
                        <TouchableOpacity
                          style={styles.createProjectBtn}
                          onPress={() => handleCreateProject(purchase)}
                        >
                          <Ionicons
                            name="add-circle-outline"
                            size={16}
                            color="#FFFFFF"
                          />
                          <Text style={styles.createProjectBtnText}>
                            Create Project
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )
          ) : requests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="document-text-outline"
                size={64}
                color="#D1D5DB"
              />
              <Text style={styles.emptyTitle}>
                {activeFilter === "all"
                  ? "No requests yet"
                  : "No requests found"}
              </Text>
              <Text style={styles.emptySubtitle}>
                {activeFilter === "all"
                  ? "Tap the + button below to create your first design request"
                  : "Try adjusting your filters to see more results."}
              </Text>
            </View>
          ) : (
            requests.map((request) => {
              const statusStyle = getStatusStyle(request.status);
              const images = getImages(request);
              const currentImage =
                images.length > 0
                  ? images[carouselIndex % images.length]
                  : null;

              const isHidden = !!request.is_hidden;

              return (
                <View key={request.id} style={styles.requestCard}>
                  <TouchableOpacity
                    style={styles.cardTouchable}
                    onPress={() =>
                      router.push(
                        `/(client-tabs)/request-detail/${request.id}` as any,
                      )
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

                      {/* 🔧 UPDATED: Show "Hidden" badge instead of status badge if hidden */}
                      {isHidden ? (
                        <View
                          style={[
                            styles.statusBadge,
                            { backgroundColor: "#6B7280" },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusBadgeText,
                              { color: "#FFFFFF" },
                            ]}
                          >
                            Hidden
                          </Text>
                        </View>
                      ) : (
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
                            {getStatusText(request.status)}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.cardContent}>
                      <View style={styles.cardTitleRow}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {request.project_title}
                        </Text>

                        {/* 🔧 UPDATED: Toggle between Hide and Unhide with distinctly different icons */}
                        {(request.status === "waiting" ||
                          request.status === "pending_requests") && (
                          <TouchableOpacity
                            style={styles.toggleVisibilityBtn}
                            onPress={() =>
                              isHidden
                                ? handleUnhideRequest(request.id)
                                : handleHideRequest(request.id)
                            }
                            activeOpacity={0.7}
                          >
                            <Ionicons
                              name={isHidden ? "eye" : "eye-off"}
                              size={20}
                              color={isHidden ? "#22B8B2" : "#6B7280"}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                      <View style={styles.cardMeta}>
                        <Ionicons
                          name="calendar-outline"
                          size={14}
                          color="#6B7280"
                        />
                        <Text style={styles.cardMetaText}>
                          Submitted {formatDate(request.date_submitted)}
                        </Text>
                      </View>
                      {request.designer_name &&
                        request.designer_name !== "Unassigned" && (
                          <View style={styles.cardMeta}>
                            <Ionicons
                              name="person-outline"
                              size={14}
                              color="#6B7280"
                            />
                            <Text style={styles.cardMetaText}>
                              Designer: {request.designer_name}
                            </Text>
                          </View>
                        )}
                    </View>
                  </TouchableOpacity>

                  <View style={styles.cardActions}>
                    {request.status === "pending_requests" && (
                      <TouchableOpacity
                        style={styles.viewRequestsBtn}
                        onPress={() => fetchProposals(request.id)}
                      >
                        <Ionicons
                          name="people-outline"
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.viewRequestsBtnText}>
                          View Requests ({request.proposals_count})
                        </Text>
                      </TouchableOpacity>
                    )}

                    {request.status === "in_progress" && (
                      <>
                        <TouchableOpacity
                          style={styles.chatBtn}
                          onPress={() =>
                            handleChatDesigner(
                              request.designer,
                              request.designer_name,
                            )
                          }
                        >
                          <Ionicons
                            name="chatbubble-outline"
                            size={18}
                            color="#1F3A5F"
                          />
                          <Text style={styles.chatBtnText}>Chat Designer</Text>
                        </TouchableOpacity>
                        {!request.pre_made_design && (
                          <TouchableOpacity
                            style={styles.cancelBtn}
                            onPress={() => {
                              setSelectedCancelId(request.id);
                              setShowCancelModal(true);
                            }}
                          >
                            <Ionicons
                              name="close-circle-outline"
                              size={18}
                              color="#FFFFFF"
                            />
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                          </TouchableOpacity>
                        )}
                      </>
                    )}

                    {(request.status === "design_uploaded" ||
                      request.status === "design_approval_waiting" ||
                      request.status === "revision_requested" ||
                      request.status === "design_reuploaded") && (
                      <>
                        {request.status !== "revision_requested" && (
                          <TouchableOpacity
                            style={[
                              styles.chatBtn,
                              isApproving && styles.btnDisabled,
                            ]}
                            onPress={async () => {
                              setIsApproving(true);
                              try {
                                await api.post(
                                  `projects/client/requests/${request.id}/design-action/`,
                                  { action: "revision" },
                                );
                                if (request.designer) {
                                  const reqImages = getImages(request);
                                  const projectInfo = {
                                    id: request.id,
                                    title: request.project_title,
                                    cover_image:
                                      reqImages.length > 0
                                        ? reqImages[0]
                                        : null,
                                    house_type: request.house_type?.replace(
                                      "_",
                                      " ",
                                    ),
                                    floor_area: `${request.floor_area} sqm`,
                                  };
                                  const messageContent = `REVISION_REQUESTED:${JSON.stringify(projectInfo)}`;
                                  await api.post("projects/chat/send/", {
                                    receiver_id: request.designer,
                                    content: messageContent,
                                  });
                                }
                                Alert.alert(
                                  "Success",
                                  "Revision requested! Redirecting to chat...",
                                );
                                router.push({
                                  pathname: "/(client-tabs)/chat/[userId]",
                                  params: {
                                    userId: request.designer.toString(),
                                    userName: request.designer_name,
                                  },
                                });
                                fetchData();
                              } catch (error) {
                                console.error("Revision request error:", error);
                                Alert.alert(
                                  "Error",
                                  "Failed to request revision.",
                                );
                              } finally {
                                setIsApproving(false);
                              }
                            }}
                            disabled={isApproving}
                          >
                            {isApproving ? (
                              <ActivityIndicator size="small" color="#1F3A5F" />
                            ) : (
                              <>
                                <Ionicons
                                  name="chatbubble-outline"
                                  size={18}
                                  color="#1F3A5F"
                                />
                                <Text style={styles.chatBtnText}>
                                  Request Revision
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        )}

                        <TouchableOpacity
                          style={styles.viewArBtn}
                          onPress={() => {
                            if (request.design_file) {
                              router.push({
                                pathname: "/(client-tabs)/view-ar",
                                params: {
                                  modelUrl: request.design_file,
                                  projectTitle: request.project_title,
                                },
                              });
                            } else {
                              Alert.alert(
                                "Info",
                                "No 3D model available for this project yet.",
                              );
                            }
                          }}
                        >
                          <Ionicons name="cube" size={18} color="#FFFFFF" />
                          <Text style={styles.viewArBtnText}>View AR</Text>
                        </TouchableOpacity>
                      </>
                    )}

                    {request.status === "completed" && (
                      <>
                        {request.design_file && (
                          <TouchableOpacity
                            style={styles.viewArBtn}
                            onPress={() => {
                              router.push({
                                pathname: "/(client-tabs)/view-ar",
                                params: {
                                  modelUrl: request.design_file,
                                  projectTitle: request.project_title,
                                },
                              });
                            }}
                          >
                            <Ionicons name="cube" size={18} color="#FFFFFF" />
                            <Text style={styles.viewArBtnText}>View AR</Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          style={styles.chatBtn}
                          onPress={() =>
                            handleChatDesigner(
                              request.designer,
                              request.designer_name,
                            )
                          }
                        >
                          <Ionicons
                            name="chatbubble-outline"
                            size={18}
                            color="#1F3A5F"
                          />
                          <Text style={styles.chatBtnText}>Chat Designer</Text>
                        </TouchableOpacity>
                      </>
                    )}

                    {request.status === "cancellation_approval_waiting" && (
                      <TouchableOpacity
                        style={[
                          styles.approveBtn,
                          isApproving && styles.btnDisabled,
                        ]}
                        onPress={() => handleApproveCancellation(request.id)}
                        disabled={isApproving}
                      >
                        {isApproving ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons
                              name="checkmark-circle-outline"
                              size={18}
                              color="#FFFFFF"
                            />
                            <Text style={styles.approveBtnText}>
                              Approve Cancel
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}

                    {request.status === "cancelled" && (
                      <TouchableOpacity
                        style={[
                          styles.approveBtn,
                          isApproving && styles.btnDisabled,
                        ]}
                        onPress={() => handleReopenRequest(request.id)}
                        disabled={isApproving}
                      >
                        {isApproving ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons
                              name="refresh-outline"
                              size={18}
                              color="#FFFFFF"
                            />
                            <Text style={styles.approveBtnText}>
                              Reopen Request
                            </Text>
                          </>
                        )}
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
        visible={showProposalsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProposalsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Designer Requests</Text>
              <TouchableOpacity onPress={() => setShowProposalsModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {loadingProposals ? (
              <ActivityIndicator
                size="large"
                color="#22B8B2"
                style={{ marginTop: 20 }}
              />
            ) : proposals.length === 0 ? (
              <Text style={styles.emptyModalText}>No pending requests.</Text>
            ) : (
              <ScrollView style={styles.proposalsList}>
                {proposals.map((proposal) => (
                  <View key={proposal.id} style={styles.proposalItem}>
                    <View style={styles.proposalHeader}>
                      {proposal.designer_profile_picture ? (
                        <Image
                          source={{ uri: proposal.designer_profile_picture }}
                          style={styles.proposalAvatar}
                        />
                      ) : (
                        <View style={styles.proposalAvatarPlaceholder}>
                          <Ionicons name="person" size={20} color="#FFFFFF" />
                        </View>
                      )}
                      <View style={styles.proposalInfo}>
                        <Text style={styles.proposalName}>
                          {proposal.designer_name}
                        </Text>
                        <Text style={styles.proposalDate}>
                          {new Date(proposal.created_at).toLocaleDateString()}
                        </Text>
                      </View>
                    </View>
                    {proposal.proposal_message ? (
                      <Text style={styles.proposalMessage}>
                        {proposal.proposal_message}
                      </Text>
                    ) : (
                      <Text style={styles.proposalMessage}>
                        No additional message provided.
                      </Text>
                    )}
                    <TouchableOpacity
                      style={[
                        styles.approveProposalBtn,
                        approvingProposalId === proposal.id &&
                          styles.btnDisabled,
                      ]}
                      onPress={() =>
                        selectedRequestId &&
                        handleApproveProposal(proposal.id, selectedRequestId)
                      }
                      disabled={approvingProposalId === proposal.id}
                    >
                      {approvingProposalId === proposal.id ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color="#FFFFFF"
                          />
                          <Text style={styles.approveProposalBtnText}>
                            Approve & Assign
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showCancelModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCancelModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cancel Project</Text>
              <TouchableOpacity onPress={() => setShowCancelModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDescription}>
              Please provide a reason for cancelling this project. The designer
              will be notified and can approve the cancellation.
            </Text>
            <TextInput
              style={styles.proposalInput}
              placeholder="e.g., The designer has not responded for several days..."
              placeholderTextColor="#9CA3AF"
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[
                styles.submitProposalBtn,
                isApproving && styles.btnDisabled,
              ]}
              onPress={handleRequestCancellation}
              disabled={isApproving || !cancelReason.trim()}
            >
              {isApproving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="close-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.submitProposalBtnText}>
                    Request Cancellation
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {activeMainTab === "requests" && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push("/(client-tabs)/create-request")}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      )}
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
  mainTabContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },
  mainTab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
  },
  mainTabActive: { backgroundColor: "#1F3A5F", borderColor: "#1F3A5F" },
  mainTabText: { fontSize: 14, fontFamily: "Inter-SemiBold", color: "#6B7280" },
  mainTabTextActive: { color: "#FFFFFF" },
  filterSection: { marginBottom: 16 },
  filterContent: { paddingHorizontal: 20, alignItems: "center" },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  filterChipActive: { backgroundColor: "#22B8B2", borderColor: "#22B8B2" },
  filterChipText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
  },
  filterChipTextActive: { color: "#FFFFFF" },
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
  // 🔧 REMOVED: Dimming and border styles for hidden cards as requested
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
    marginRight: 8,
  },
  toggleVisibilityBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
  },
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
  viewRequestsBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#1F3A5F",
    gap: 6,
  },
  viewRequestsBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  chatBtn: {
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
  chatBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginLeft: 6,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#EF4444",
    gap: 6,
  },
  cancelBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  approveBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#22B8B2",
    gap: 6,
  },
  approveBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  viewArBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#2c22b8",
  },
  viewArBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
    marginLeft: 6,
  },
  fab: {
    position: "absolute",
    bottom: 30,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#22B8B2",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  browseBtn: {
    marginTop: 20,
    backgroundColor: "#22B8B2",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
  },
  browseBtnText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  purchasesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  purchaseCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#D1FAE5",
  },
  purchaseImageContainer: {
    height: 120,
    position: "relative",
    backgroundColor: "#F3F4F6",
  },
  purchaseImage: { width: "100%", height: "100%" },
  purchaseImagePlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  approvedBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  approvedBadgeText: {
    fontSize: 10,
    fontFamily: "Inter-SemiBold",
    color: "#059669",
  },
  purchaseContent: { padding: 10 },
  purchaseTitle: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 6,
    minHeight: 32,
  },
  purchaseMeta: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  purchaseMetaText: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginLeft: 4,
  },
  priceOfferedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginTop: 6,
    marginBottom: 6,
    gap: 4,
  },
  priceOfferedText: {
    fontSize: 11,
    fontFamily: "Inter-SemiBold",
    color: "#059669",
  },
  purchaseNotes: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    fontStyle: "italic",
    marginBottom: 8,
    lineHeight: 14,
  },
  createProjectBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1F3A5F",
    paddingVertical: 8,
    borderRadius: 16,
    gap: 4,
    marginTop: 4,
  },
  createProjectBtnText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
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
    maxHeight: "70%",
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
  emptyModalText: {
    textAlign: "center",
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 20,
  },
  proposalsList: { maxHeight: 400 },
  proposalItem: {
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  proposalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  proposalAvatar: { width: 40, height: 40, borderRadius: 20 },
  proposalAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
  },
  proposalInfo: { marginLeft: 12, flex: 1 },
  proposalName: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
  },
  proposalDate: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 2,
  },
  proposalMessage: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#4B5563",
    fontStyle: "italic",
    marginBottom: 12,
    lineHeight: 18,
  },
  approveProposalBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#10B981",
    gap: 6,
  },
  approveProposalBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  btnDisabled: { opacity: 0.6 },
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
    minHeight: 100,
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
    backgroundColor: "#EF4444",
    gap: 8,
  },
  submitProposalBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
