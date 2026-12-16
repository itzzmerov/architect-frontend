import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [showProposalModal, setShowProposalModal] = useState(false);
  const [proposalMessage, setProposalMessage] = useState("");
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  const refreshRequest = useCallback(async () => {
    try {
      const response = await api.get(`projects/client/requests/${id}/`);
      setRequest(response.data);
    } catch (error) {
      console.error("Error refreshing request:", error);
    }
  }, [id]);

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const response = await api.get(`projects/client/requests/${id}/`);
        if (isMounted) setRequest(response.data);
      } catch (error) {
        if (isMounted) {
          console.error("Error fetching request:", error);
          Alert.alert(
            "Request Unavailable",
            "This request is no longer available or has been taken by another designer.",
          );
          router.back();
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadData();
    return () => {
      isMounted = false;
    };
  }, [id, router]);

  useEffect(() => {
    const handleProjectUpdate = (payload: any) => {
      const project = payload.project || payload.data?.project || payload;
      if (project && String(project.id) === String(id)) {
        refreshRequest();
      }
    };
    websocketService.connect();
    websocketService.on("project_status_updated", handleProjectUpdate);
    return () => {
      websocketService.off("project_status_updated", handleProjectUpdate);
    };
  }, [id, refreshRequest]);

  // 🔧 UPDATED: Handle cover_images array instead of single cover_image
  const getValidCoverImages = () => {
    if (
      request?.cover_images &&
      Array.isArray(request.cover_images) &&
      request.cover_images.length > 0
    ) {
      return request.cover_images;
    }
    if (
      request?.pre_made_design?.cover_images &&
      Array.isArray(request.pre_made_design.cover_images) &&
      request.pre_made_design.cover_images.length > 0
    ) {
      return request.pre_made_design.cover_images;
    }
    return [];
  };

  // 🔧 NEW: Carousel logic for multiple cover images
  useEffect(() => {
    const validCoverImages = getValidCoverImages();
    if (validCoverImages.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % validCoverImages.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [request]);

  const openProposalModal = () => {
    setProposalMessage(
      "I am interested in this project and would love to work on it. I have reviewed the requirements and am ready to start.",
    );
    setShowProposalModal(true);
  };

  const submitProposal = async () => {
    setIsSubmittingProposal(true);
    try {
      await api.post(`projects/designer/requests/${id}/propose/`, {
        proposal: proposalMessage,
      });
      Alert.alert("Success", "Proposal sent! Waiting for client approval.");
      setShowProposalModal(false);
      setProposalMessage("");
      refreshRequest();
    } catch (error) {
      Alert.alert("Error", "Failed to send proposal.");
    } finally {
      setIsSubmittingProposal(false);
    }
  };

  const handleUploadDesign = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["model/gltf-binary", "application/octet-stream", "*/*"],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      setIsSubmitting(true);

      try {
        const payload = new FormData();
        payload.append("design_file", {
          uri: asset.uri,
          type: asset.mimeType || "application/octet-stream",
          name: asset.name || "house_model.glb",
        } as any);

        await api.post(`projects/designer/requests/${id}/upload/`, payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        Alert.alert("Success", "3D Model uploaded successfully!");
        refreshRequest();
      } catch (error) {
        console.error("Upload error:", error);
        Alert.alert("Error", "Failed to upload 3D model. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error("Document picker error:", error);
      Alert.alert("Error", "Failed to select file.");
    }
  };

  const handleRequestCancellation = async () => {
    if (!cancelReason.trim()) {
      Alert.alert("Error", "Please provide a reason for cancellation.");
      return;
    }
    setIsCancelling(true);
    try {
      await api.post(`projects/projects/${id}/cancel/`, {
        reason: cancelReason.trim(),
      });
      Alert.alert(
        "Success",
        "Cancellation requested. Waiting for client's approval.",
      );
      setShowCancelModal(false);
      setCancelReason("");
      refreshRequest();
    } catch (error) {
      console.error("Cancel error:", error);
      Alert.alert("Error", "Failed to request cancellation.");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleChatClient = async () => {
    if (request?.client) {
      try {
        // 🔧 UPDATED: Safely get the first cover image
        const coverImg = request.cover_images?.[0] || request.cover_image;
        const sharePayload = {
          id: request.id,
          title: request.project_title,
          cover_image: coverImg,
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
        return { bg: "#FEF3C7", text: "#D97706" };
      case "pending_requests":
        return { bg: "#DBEAFE", text: "#2563EB" };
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

  const statusStyle = getStatusStyle(request.status);
  const statusText = getStatusText(
    request.status,
    request.has_my_proposal || false,
  );
  const validCoverImages = getValidCoverImages();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Project Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.coverImageContainer}>
          {validCoverImages.length > 0 ? (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setPreviewImage(validCoverImages[currentIndex])}
            >
              <Image
                source={{ uri: validCoverImages[currentIndex] }}
                style={styles.coverImage}
                resizeMode="cover"
              />
              <View style={styles.zoomOverlay}>
                <Ionicons name="expand-outline" size={24} color="#FFFFFF" />
              </View>
              {validCoverImages.length > 1 && (
                <View style={styles.imageCountBadge}>
                  <Ionicons name="images" size={14} color="#FFFFFF" />
                  <Text style={styles.imageCountText}>
                    {validCoverImages.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ) : (
            <View style={styles.coverImagePlaceholder}>
              <Ionicons name="home-outline" size={64} color="#D1D5DB" />
              <Text style={{ color: "#9CA3AF", marginTop: 8, fontSize: 14 }}>
                No Cover Image
              </Text>
            </View>
          )}

          {validCoverImages.length > 1 && (
            <View style={styles.paginationContainer}>
              {validCoverImages.map((_: any, idx: number) => (
                <View
                  key={idx}
                  style={[
                    styles.paginationDot,
                    idx === currentIndex && styles.paginationDotActive,
                  ]}
                />
              ))}
            </View>
          )}

          <View
            style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}
          >
            <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>
              {statusText}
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
          {request.client_name && (
            <View style={styles.metaRow}>
              <Ionicons name="person-outline" size={16} color="#6B7280" />
              <Text style={styles.metaText}>Client: {request.client_name}</Text>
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

        {[
          "in_progress",
          "revision_requested",
          "design_approval_waiting",
          "design_reuploaded",
          "completed",
        ].includes(request.status) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>My Design Submission</Text>
            {request.design_file ? (
              <View>
                <View style={styles.submittedDesignPlaceholder}>
                  <Ionicons name="cube" size={64} color="#22B8B2" />
                  <Text style={styles.submittedDesignText}>
                    3D Model Uploaded
                  </Text>
                  <Text style={styles.submittedDesignSubtext} numberOfLines={1}>
                    {request.design_file}
                  </Text>
                </View>

                {(request.status === "in_progress" ||
                  request.status === "revision_requested") && (
                  <TouchableOpacity
                    style={styles.reuploadBtn}
                    onPress={handleUploadDesign}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#22B8B2" />
                    ) : (
                      <>
                        <Ionicons
                          name="refresh-outline"
                          size={16}
                          color="#22B8B2"
                        />
                        <Text style={styles.reuploadBtnText}>
                          Re-upload 3D Model
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
                {[
                  "design_approval_waiting",
                  "design_reuploaded",
                  "completed",
                ].includes(request.status) && (
                  <View style={styles.submittedBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color="#059669"
                    />
                    <Text style={styles.submittedBadgeText}>
                      {request.status === "completed"
                        ? "Project Completed"
                        : "Design Submitted"}
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              <TouchableOpacity
                style={styles.uploadPlaceholder}
                onPress={handleUploadDesign}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="large" color="#22B8B2" />
                ) : (
                  <>
                    <Ionicons name="cube-outline" size={40} color="#22B8B2" />
                    <Text style={styles.uploadPlaceholderText}>
                      Tap to upload 3D Model (.glb)
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* 🔧 UPDATED: House Details aligned with new schema */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>House Details</Text>
          <DetailRow
            label="House Type"
            value={request.house_type?.replace(/_/g, " ") || "N/A"}
          />
          <DetailRow
            label="House Style"
            value={
              request.house_style?.replace(/_/g, " ") ||
              request.design_style?.replace(/_/g, " ") ||
              "N/A"
            }
          />
          <DetailRow
            label="Floor Area"
            value={`${request.floor_area || "N/A"} sqm`}
          />
          {request.spatial_requirements &&
            request.spatial_requirements.length > 0 && (
              <DetailRow
                label="Spatial Req."
                value={request.spatial_requirements.join(", ")}
              />
            )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lot Information</Text>
          <DetailRow
            label="Lot Area"
            value={`${request.lot_area || "N/A"} sqm`}
          />
          <DetailRow
            label="Location"
            value={request.location_address || "N/A"}
          />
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

          {request.lot_images && request.lot_images.length > 0 && (
            <View style={styles.lotImagesContainer}>
              <Text style={styles.inputLabel}>Lot Images</Text>
              <View style={styles.imageGrid}>
                {request.lot_images.map((image: string, index: number) => (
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
                ))}
              </View>
            </View>
          )}
        </View>

        {/* 🔧 UPDATED: Design Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Design Preferences</Text>
          {request.design_preferences &&
            request.design_preferences.length > 0 && (
              <DetailRow
                label="Preferences"
                value={request.design_preferences.join(", ")}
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

      {/* 🔧 UPDATED: Action Bar with flexWrap to support 3-button layout */}
      <View style={styles.actionBar}>
        {request.client && (
          <TouchableOpacity style={styles.chatBtn} onPress={handleChatClient}>
            <Ionicons name="chatbubble-outline" size={20} color="#1F3A5F" />
            <Text style={styles.chatBtnText}>Chat Client</Text>
          </TouchableOpacity>
        )}

        {(request.status === "waiting" ||
          request.status === "pending_requests") && (
          <TouchableOpacity
            style={[
              styles.acceptBtn,
              isSubmittingProposal && styles.btnDisabled,
            ]}
            onPress={openProposalModal}
            disabled={isSubmittingProposal}
          >
            <Ionicons name="paper-plane-outline" size={20} color="#FFFFFF" />
            <Text style={styles.acceptBtnText}>Send Proposal</Text>
          </TouchableOpacity>
        )}

        {[
          "in_progress",
          "revision_requested",
          "design_approval_waiting",
          "design_reuploaded",
        ].includes(request.status) && (
          <TouchableOpacity
            style={[styles.cancelBtn, isCancelling && styles.btnDisabled]}
            onPress={() => setShowCancelModal(true)}
            disabled={isCancelling}
          >
            <Ionicons name="close-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.cancelBtnText}>Cancel Project</Text>
          </TouchableOpacity>
        )}

        {request.status === "cancellation_approval_waiting" && (
          <View
            style={[
              styles.cancelBtn,
              {
                backgroundColor: "#9CA3AF",
                justifyContent: "center",
                width: "100%",
              },
            ]}
          >
            <Ionicons name="time-outline" size={20} color="#FFFFFF" />
            <Text style={styles.cancelBtnText}>Cancellation Pending</Text>
          </View>
        )}

        {/* 🔧 UPDATED: View AR button. Conditionally applies 'wideBtn' to force it to the next row when it's the 3rd button */}
        {["design_approval_waiting", "design_reuploaded", "completed"].includes(
          request.status,
        ) &&
          request.design_file && (
            <TouchableOpacity
              style={[
                styles.viewArBtn,
                // Force to next line ONLY when it's the 3rd button
                (request.status === "design_approval_waiting" ||
                  request.status === "design_reuploaded") &&
                  styles.wideBtn,
              ]}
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
              <Ionicons name="cube" size={20} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>View AR</Text>
            </TouchableOpacity>
          )}
      </View>

      <Modal
        visible={showProposalModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProposalModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.proposalModalContent}>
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
              Please provide a reason for cancelling this project. The client
              will be notified.
            </Text>
            <TextInput
              style={styles.proposalInput}
              placeholder="e.g., The client has been unresponsive..."
              placeholderTextColor="#9CA3AF"
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[
                styles.cancelSubmitBtn,
                isCancelling && styles.btnDisabled,
              ]}
              onPress={handleRequestCancellation}
              disabled={isCancelling || !cancelReason.trim()}
            >
              {isCancelling ? (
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
  imageCountBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  imageCountText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  paginationContainer: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  paginationDotActive: {
    backgroundColor: "#FFFFFF",
    width: 20,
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
  acceptBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
    gap: 6,
  },
  acceptBtnText: {
    fontSize: 15,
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
  cancelSubmitBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#EF4444",
    gap: 8,
  },
  actionBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
    marginLeft: 8,
  },
  btnDisabled: { opacity: 0.6 },
  viewArBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: "#22B8B2",
  },
  wideBtn: {
    width: "100%",
  },
  submittedDesignPlaceholder: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#22B8B2",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  submittedDesignText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#0F766E",
    marginTop: 8,
  },
  submittedDesignSubtext: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#115E59",
    marginTop: 4,
    textAlign: "center",
  },
  reuploadBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#22B8B2",
  },
  reuploadBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginLeft: 6,
  },
  submittedBadge: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#D1FAE5",
  },
  submittedBadgeText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#059669",
    marginLeft: 6,
  },
  uploadPlaceholder: {
    borderWidth: 2,
    borderColor: "#22B8B2",
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F0FDFA",
  },
  uploadPlaceholderText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginTop: 10,
  },
  proposalModalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "80%",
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
  modalCloseButton: { position: "absolute", top: 50, right: 20, zIndex: 10 },
  previewImage: { width: "100%", height: "80%" },
});
