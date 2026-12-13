import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../../../utils/api";
import { formatBudget } from "../../../utils/formatters";
import websocketService from "../../../utils/websocket";

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [request, setRequest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isApproving, setIsApproving] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const [showProposalsModal, setShowProposalsModal] = useState(false);
  const [proposals, setProposals] = useState<any[]>([]);
  const [loadingProposals, setLoadingProposals] = useState(false);
  const [approvingProposalId, setApprovingProposalId] = useState<number | null>(
    null,
  );

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const refreshData = React.useCallback(async () => {
    try {
      const response = await api.get(`projects/client/requests/${id}/`);
      setRequest(response.data);
    } catch (error) {
      console.error("Error refreshing request:", error);
    }
  }, [id]);

  React.useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const response = await api.get(`projects/client/requests/${id}/`);
        if (isMounted) setRequest(response.data);
      } catch (error) {
        if (isMounted) console.error("Error fetching request:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadData();
    return () => {
      isMounted = false;
    };
  }, [id]);

  React.useEffect(() => {
    const handleProjectUpdate = (payload: any) => {
      const project = payload.project || payload.data?.project || payload;
      if (project && String(project.id) === String(id)) {
        refreshData();
      }
    };
    websocketService.connect();
    websocketService.on("project_status_updated", handleProjectUpdate);
    return () => {
      websocketService.off("project_status_updated", handleProjectUpdate);
    };
  }, [id, refreshData]);

  const handleDesignAction = async (action: "approve" | "revision") => {
    setIsApproving(true);
    try {
      await api.post(`projects/client/requests/${id}/design-action/`, {
        action,
      });
      Alert.alert(
        "Success",
        action === "approve"
          ? "Project marked as completed!"
          : "Revision requested!",
      );
      refreshData();
    } catch (error) {
      Alert.alert("Error", `Failed to ${action} design.`);
    } finally {
      setIsApproving(false);
    }
  };

  const handleApproveCancellation = async () => {
    setIsApproving(true);
    try {
      await api.post(`projects/projects/${id}/approve-cancellation/`);
      Alert.alert("Success", "Cancellation approved.");
      refreshData();
    } catch (error) {
      Alert.alert("Error", "Failed to approve cancellation.");
    } finally {
      setIsApproving(false);
    }
  };

  const handleRequestCancellation = async () => {
    if (!cancelReason.trim()) {
      Alert.alert("Error", "Please provide a reason for cancellation.");
      return;
    }
    setIsApproving(true);
    try {
      await api.post(`projects/projects/${id}/cancel/`, {
        reason: cancelReason.trim(),
      });
      Alert.alert(
        "Success",
        "Cancellation requested. Waiting for designer's approval.",
      );
      setShowCancelModal(false);
      setCancelReason("");
      refreshData();
    } catch (error) {
      console.error("Cancel error:", error);
      Alert.alert("Error", "Failed to request cancellation.");
    } finally {
      setIsApproving(false);
    }
  };

  const handleChatDesigner = () => {
    if (request.designer) {
      router.push({
        pathname: "/(client-tabs)/chat/[userId]",
        params: {
          userId: request.designer.toString(),
          userName: request.designer_name,
        },
      });
    } else {
      Alert.alert("Error", "No designer assigned to this project yet.");
    }
  };

  const fetchProposals = async () => {
    setLoadingProposals(true);
    try {
      const res = await api.get(`projects/client/requests/${id}/proposals/`);
      setProposals(res.data);
      setShowProposalsModal(true);
    } catch (error) {
      console.error("Error fetching proposals:", error);
      Alert.alert("Error", "Failed to load proposals.");
    } finally {
      setLoadingProposals(false);
    }
  };

  const handleApproveProposal = async (proposalId: number) => {
    setApprovingProposalId(proposalId);
    try {
      await api.post(
        `projects/client/requests/${id}/proposals/${proposalId}/approve/`,
      );
      Alert.alert(
        "Success",
        "Designer approved! The project is now in progress.",
      );
      setShowProposalsModal(false);
      refreshData();
    } catch (error) {
      Alert.alert("Error", "Failed to approve designer.");
    } finally {
      setApprovingProposalId(null);
    }
  };

  // 🔧 NEW: Helpers to safely parse arrays that might be stored as JSON strings
  const getArrayText = (val: any) => {
    if (!val) return "";
    if (Array.isArray(val)) return val.join(", ");
    if (typeof val === "string") {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed.join(", ") : val;
      } catch {
        return val;
      }
    }
    return String(val);
  };

  const getImagesArray = (images: any) => {
    if (!images) return [];
    if (Array.isArray(images)) return images;
    if (typeof images === "string") {
      try {
        const parsed = JSON.parse(images);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      </SafeAreaView>
    );
  }

  if (!request) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <Text>Request not found</Text>
        </View>
      </SafeAreaView>
    );
  }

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

  const getStatusColor = (status: string) => {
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

  const statusColor = getStatusColor(request.status);
  const isPreMadeDesign = !!request.pre_made_design;

  const getValidCoverImage = () => {
    const img = request.cover_image;
    if (
      typeof img === "string" &&
      img.startsWith("http") &&
      !img.includes("/media/https")
    ) {
      return img;
    }
    return request.pre_made_design?.cover_image || null;
  };

  const validCoverImage = getValidCoverImage();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(client-tabs)/projects")}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Request Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.coverImageContainer}>
          {validCoverImage ? (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setPreviewImage(validCoverImage)}
            >
              <Image
                source={{ uri: validCoverImage }}
                style={styles.coverImage}
                resizeMode="cover"
              />
              <View style={styles.zoomOverlay}>
                <Ionicons name="expand-outline" size={24} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.coverImagePlaceholder}>
              <Ionicons name="home-outline" size={64} color="#D1D5DB" />
              <Text style={{ color: "#9CA3AF", marginTop: 8, fontSize: 14 }}>
                No Cover Image
              </Text>
            </View>
          )}
          <View
            style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}
          >
            <Text style={[styles.statusBadgeText, { color: statusColor.text }]}>
              {getStatusText(request.status)}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.projectTitle}>{request.project_title}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={16} color="#6B7280" />
            <Text style={styles.metaText}>
              Submitted {new Date(request.date_submitted).toLocaleDateString()}
            </Text>
          </View>
          {request.designer_name && request.designer_name !== "Unassigned" && (
            <View style={styles.metaRow}>
              <Ionicons name="person-outline" size={16} color="#6B7280" />
              <Text style={styles.metaText}>
                Designer: {request.designer_name}
              </Text>
            </View>
          )}
        </View>

        {request.status === "cancelled" && request.cancellation_reason && (
          <View
            style={[
              styles.section,
              { borderLeftWidth: 4, borderLeftColor: "#EF4444" },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: "#EF4444" }]}>
              Cancellation Reason
            </Text>
            <Text style={styles.notesText}>{request.cancellation_reason}</Text>
          </View>
        )}

        {request.design_file && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {isPreMadeDesign ? "Pre-made Design Preview" : "Final Design"}
            </Text>
            <View style={styles.designFileContainer}>
              <Ionicons name="cube" size={64} color="#22B8B2" />
              <Text style={styles.designFileText}>3D Model Ready</Text>
              <Text style={styles.designFileSubtext}>
                Tap below to view in Augmented Reality
              </Text>
            </View>

            {(request.status === "design_uploaded" ||
              request.status === "design_approval_waiting" ||
              request.status === "design_reuploaded" ||
              request.status === "completed") && (
              <TouchableOpacity
                style={styles.sectionViewArBtn}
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
                <Ionicons name="cube" size={20} color="#FFFFFF" />
                <Text style={styles.sectionViewArBtnText}>View AR</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.notesText}>
              {isPreMadeDesign
                ? "This is a 3D model. Tap the button below to view it in Augmented Reality."
                : "Your designer has submitted the 3D design. Tap the button below to view and interact with it in Augmented Reality."}
            </Text>
          </View>
        )}

        {/* 🔧 UPDATED: House Details now includes House Style and Spatial Requirements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>House Details</Text>
          <DetailRow
            label="House Type"
            value={request.house_type?.replace(/_/g, " ")}
          />
          <DetailRow
            label="House Style"
            value={
              request.house_style?.replace(/_/g, " ") ||
              request.design_style?.replace(/_/g, " ")
            }
          />
          <DetailRow label="Storeys" value={request.num_storeys} />
          <DetailRow label="Rooms" value={request.num_rooms} />
          <DetailRow label="Floor Area" value={`${request.floor_area} sqm`} />
          {request.spatial_requirements && (
            <DetailRow
              label="Spatial Req."
              value={getArrayText(request.spatial_requirements)}
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lot Information</Text>
          <DetailRow label="Lot Area" value={`${request.lot_area} sqm`} />
          <DetailRow label="Location" value={request.location_address} />
          {request.lot_classification && (
            <DetailRow
              label="Classification"
              value={request.lot_classification}
            />
          )}
          {request.terrain_type && (
            <DetailRow
              label="Terrain"
              value={request.terrain_type?.replace(/_/g, " ")}
            />
          )}
          {request.zoning_type && (
            <DetailRow label="Zoning" value={request.zoning_type} />
          )}

          {request.latitude && request.longitude && (
            <View style={styles.mapContainer}>
              <Text style={styles.inputLabel}>Location Map</Text>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: parseFloat(request.latitude) || 14.5995,
                  longitude: parseFloat(request.longitude) || 120.9842,
                  latitudeDelta: 0.015,
                  longitudeDelta: 0.015,
                }}
                scrollEnabled={false}
                zoomEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
              >
                <Marker
                  coordinate={{
                    latitude: parseFloat(request.latitude) || 14.5995,
                    longitude: parseFloat(request.longitude) || 120.9842,
                  }}
                  pinColor="#EF4444"
                />
              </MapView>
            </View>
          )}

          {(request.lot_images?.length > 0 || request.lot_image) && (
            <View style={styles.lotImagesContainer}>
              <Text style={styles.inputLabel}>Lot Images</Text>
              <View style={styles.imageGrid}>
                {request.lot_images ? (
                  request.lot_images.map((image: string, index: number) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.imageContainer}
                      onPress={() => setPreviewImage(image)}
                      activeOpacity={0.8}
                    >
                      <Image source={{ uri: image }} style={styles.gridImage} />
                      <View style={styles.imageOverlay}>
                        <Ionicons
                          name="expand-outline"
                          size={20}
                          color="#FFFFFF"
                        />
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <TouchableOpacity
                    style={styles.imageContainer}
                    onPress={() => setPreviewImage(request.lot_image)}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: request.lot_image }}
                      style={styles.gridImage}
                    />
                    <View style={styles.imageOverlay}>
                      <Ionicons
                        name="expand-outline"
                        size={20}
                        color="#FFFFFF"
                      />
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </View>

        {/* 🔧 UPDATED: Design Preferences now includes Design Preferences array */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Design Preferences</Text>
          {request.design_preferences && (
            <DetailRow
              label="Preferences"
              value={getArrayText(request.design_preferences)}
            />
          )}
          {request.preferred_preferences && (
            <DetailRow
              label="Custom Features"
              value={request.preferred_preferences}
            />
          )}
          {(request.budget_min || request.budget_max) && (
            <DetailRow
              label="Budget"
              value={`₱${formatBudget(request.budget_min)} - ₱${formatBudget(request.budget_max)}`}
            />
          )}
          {request.target_completion_date && (
            <DetailRow
              label="Target Date"
              value={request.target_completion_date}
            />
          )}
        </View>

        {/* 🔧 NEW: Reference Images Section */}
        {getImagesArray(request.reference_images).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reference Images</Text>
            <View style={styles.imageGrid}>
              {getImagesArray(request.reference_images).map(
                (image: string, index: number) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.imageContainer}
                    onPress={() => setPreviewImage(image)}
                    activeOpacity={0.8}
                  >
                    <Image source={{ uri: image }} style={styles.gridImage} />
                    <View style={styles.imageOverlay}>
                      <Ionicons
                        name="expand-outline"
                        size={20}
                        color="#FFFFFF"
                      />
                    </View>
                  </TouchableOpacity>
                ),
              )}
            </View>
          </View>
        )}

        {request.additional_notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Notes</Text>
            <Text style={styles.notesText}>{request.additional_notes}</Text>
          </View>
        )}

        {request.has_hoa_rules && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>HOA Rules</Text>
            <Text style={styles.notesText}>
              {request.hoa_rules_details || "This property has HOA rules."}
            </Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Action Bars based on statuses */}
      {request.status === "pending_requests" && (
        <View style={styles.actionBar}>
          <TouchableOpacity
            style={styles.showRequestsBtn}
            onPress={fetchProposals}
          >
            <Ionicons name="people-outline" size={20} color="#FFFFFF" />
            <Text style={styles.showRequestsBtnText}>
              Show Requests ({request.proposals_count || 0})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {request.status === "in_progress" && (
        <View style={styles.actionBar}>
          <TouchableOpacity style={styles.chatBtn} onPress={handleChatDesigner}>
            <Ionicons name="chatbubble-outline" size={20} color="#1F3A5F" />
            <Text style={styles.chatBtnText}>Chat Designer</Text>
          </TouchableOpacity>
          {!isPreMadeDesign && (
            <TouchableOpacity
              style={[styles.cancelBtn, isApproving && styles.btnDisabled]}
              onPress={() => setShowCancelModal(true)}
              disabled={isApproving}
            >
              <Ionicons name="close-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.cancelBtnText}>Cancel Project</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {(request.status === "design_uploaded" ||
        request.status === "design_approval_waiting" ||
        request.status === "revision_requested" ||
        request.status === "design_reuploaded") && (
        <View style={styles.actionBar}>
          <View style={styles.actionRow}>
            {request.status !== "revision_requested" && (
              <TouchableOpacity
                style={[styles.chatBtn, isApproving && styles.btnDisabled]}
                onPress={() => handleDesignAction("revision")}
                disabled={isApproving}
              >
                {isApproving ? (
                  <ActivityIndicator color="#1F3A5F" />
                ) : (
                  <>
                    <Ionicons
                      name="chatbubble-outline"
                      size={20}
                      color="#1F3A5F"
                    />
                    <Text style={styles.chatBtnText}>Request Revision</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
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
              <Ionicons name="cube" size={20} color="#FFFFFF" />
              <Text style={styles.viewArBtnText}>View AR</Text>
            </TouchableOpacity>
          </View>
          {request.status !== "revision_requested" && (
            <TouchableOpacity
              style={[styles.approveBtn, isApproving && styles.btnDisabled]}
              onPress={() => handleDesignAction("approve")}
              disabled={isApproving}
            >
              {isApproving ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-done-outline"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.approveBtnText}>Approve Completion</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      {request.status === "completed" && (
        <View style={styles.actionBar}>
          <View style={styles.actionRow}>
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
                <Ionicons name="cube" size={20} color="#FFFFFF" />
                <Text style={styles.viewArBtnText}>View AR</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.chatBtn}
              onPress={handleChatDesigner}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#1F3A5F" />
              <Text style={styles.chatBtnText}>Chat Designer</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {request.status === "cancellation_approval_waiting" && (
        <View style={styles.actionBar}>
          <TouchableOpacity
            style={[styles.approveBtn, isApproving && styles.btnDisabled]}
            onPress={handleApproveCancellation}
            disabled={isApproving}
          >
            {isApproving ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color="#FFFFFF"
                />
                <Text style={styles.approveBtnText}>Approve Cancellation</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Modals */}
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
                      onPress={() => handleApproveProposal(proposal.id)}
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

      <Modal
        visible={!!previewImage}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => setPreviewImage(null)}
            activeOpacity={0.8}
          >
            <Ionicons name="close-circle" size={44} color="#FFFFFF" />
          </TouchableOpacity>
          {previewImage && (
            <Image
              source={{ uri: previewImage }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value || "—"}</Text>
  </View>
);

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
  coverImageContainer: {
    height: 250,
    position: "relative",
    backgroundColor: "#F3F4F6",
  },
  coverImage: { width: "100%", height: "100%" },
  coverImagePlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  zoomOverlay: {
    position: "absolute",
    bottom: 12,
    right: 12,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderRadius: 20,
    padding: 8,
  },
  statusBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  statusBadgeText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    textTransform: "capitalize",
  },
  section: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  projectTitle: {
    fontSize: 22,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 12,
  },
  metaRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  metaText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginLeft: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginBottom: 16,
    textTransform: "uppercase",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  detailLabel: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    flex: 1.5,
    textAlign: "right",
  },
  notesText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    lineHeight: 22,
  },
  mapContainer: { marginTop: 16 },
  map: { width: "100%", height: 200, borderRadius: 8, overflow: "hidden" },
  lotImagesContainer: { marginTop: 16 },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
  },
  imageGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  imageContainer: {
    position: "relative",
    width: "48%",
    aspectRatio: 1,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#F3F4F6",
  },
  gridImage: { width: "100%", height: "100%" },
  imageOverlay: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderRadius: 16,
    padding: 6,
  },
  actionBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    gap: 12,
    alignItems: "center",
  },
  actionRow: { flexDirection: "row", gap: 12, width: "100%" },
  approveBtn: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
  },
  approveBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  chatBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#F8F9FB",
    borderWidth: 1,
    borderColor: "#1F3A5F",
  },
  chatBtnText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginLeft: 4,
  },
  viewArBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#2c22b8",
  },
  viewArBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
    marginLeft: 8,
  },
  sectionViewArBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#2c22b8",
    marginTop: 12,
    gap: 8,
  },
  sectionViewArBtnText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  cancelBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#EF4444",
    gap: 6,
  },
  cancelBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  btnDisabled: { opacity: 0.6 },
  showRequestsBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#1F3A5F",
    gap: 8,
  },
  showRequestsBtnText: {
    fontSize: 15,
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
  modalCloseButton: { position: "absolute", top: 50, right: 20, zIndex: 10 },
  previewImage: { width: "100%", height: "80%" },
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
  designFileContainer: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#22B8B2",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },
  designFileText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#0F766E",
    marginTop: 8,
  },
  designFileSubtext: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#115E59",
    marginTop: 4,
  },
});
