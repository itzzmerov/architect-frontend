import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../../utils/api";
import { useAuthStore } from "../../store/authStore";
import StickyHeader from "../../components/StickyHeader";

const formatK = (val: number | null | undefined): string => {
  if (val == null || val === 0) return "0";
  if (val < 1000) return val.toString();
  const k = val / 1000;
  return k % 1 === 0 ? `${k}K` : `${k.toFixed(1)}K`;
};

export default function DesignerPurchaseRequestsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [expandedDesignId, setExpandedDesignId] = useState<number | null>(null);

  const fetchRequests = async () => {
    try {
      const response = await api.get("projects/designer/purchase-requests/");
      setRequests(response.data);
    } catch (error) {
      console.error("Error fetching purchase requests:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchRequests();
    }, []),
  );

  const groupedRequests = requests.reduce((acc: any, req: any) => {
    const designId = req.design;
    if (!acc[designId]) {
      acc[designId] = {
        designId,
        designTitle: req.design_title,
        designCoverImage: req.design_cover_image,
        requests: [],
      };
    }
    acc[designId].requests.push(req);
    return acc;
  }, {});

  const groupedArray = Object.values(groupedRequests);

  const toggleExpand = (designId: number) => {
    setExpandedDesignId(expandedDesignId === designId ? null : designId);
  };

  const handleChatClient = async (req: any) => {
    try {
      const sharePayload = {
        id: req.design,
        title: req.design_title,
        cover_image: req.design_cover_image,
      };
      const messageString = `SHARE_DESIGN:${JSON.stringify(sharePayload)}`;

      await api.post("projects/chat/send/", {
        receiver_id: req.client,
        content: messageString,
      });
    } catch (error) {
      console.error("Failed to send design info to chat:", error);
    }

    router.push({
      pathname: "/(designer-tabs)/chat/[userId]",
      params: {
        userId: req.client.toString(),
        userName: req.client_name,
      },
    });
  };

  const handleApprove = async (reqId: number) => {
    Alert.alert(
      "Approve Purchase?",
      "Approving this will mark the design as SOLD, notify the client, and automatically reject other pending requests for this design.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          style: "default",
          onPress: async () => {
            setApprovingId(reqId);
            try {
              await api.post(
                `projects/designer/purchase-requests/${reqId}/approve/`,
              );
              Alert.alert("Success", "Purchase approved!");
              fetchRequests();
            } catch (error) {
              console.error("Failed to approve:", error);
              Alert.alert("Error", "Failed to approve.");
            } finally {
              setApprovingId(null);
            }
          },
        },
      ],
    );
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

      <View style={styles.headerSection}>
        <Text style={styles.headerTitle}>Purchase Requests</Text>
        <Text style={styles.headerSubtitle}>
          {requests.length} pending request{requests.length !== 1 ? "s" : ""}{" "}
          across {groupedArray.length} design
          {groupedArray.length !== 1 ? "s" : ""}
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchRequests();
            }}
          />
        }
      >
        {groupedArray.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="cart-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No pending requests</Text>
            <Text style={styles.emptySubtitle}>
              When clients request to buy your designs, they will appear here
              grouped by design.
            </Text>
          </View>
        ) : (
          groupedArray.map((group: any) => (
            <View key={group.designId} style={styles.designGroup}>
              <TouchableOpacity
                style={styles.designHeader}
                onPress={() => toggleExpand(group.designId)}
                activeOpacity={0.7}
              >
                {group.designCoverImage ? (
                  <Image
                    source={{ uri: group.designCoverImage }}
                    style={styles.designThumbnail}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.designThumbnailPlaceholder}>
                    <Ionicons name="image-outline" size={24} color="#9CA3AF" />
                  </View>
                )}
                <View style={styles.designHeaderContent}>
                  <Text style={styles.designTitle} numberOfLines={2}>
                    {group.designTitle}
                  </Text>
                  <Text style={styles.requestCount}>
                    {group.requests.length}{" "}
                    {group.requests.length === 1 ? "request" : "requests"}
                  </Text>
                </View>
                <Ionicons
                  name={
                    expandedDesignId === group.designId
                      ? "chevron-up"
                      : "chevron-down"
                  }
                  size={24}
                  color="#6B7280"
                />
              </TouchableOpacity>

              {expandedDesignId === group.designId && (
                <View style={styles.requestsList}>
                  {group.requests.map((req: any) => (
                    <View key={req.id} style={styles.clientCard}>
                      <View style={styles.clientHeader}>
                        {req.client_profile_picture ? (
                          <Image
                            source={{ uri: req.client_profile_picture }}
                            style={styles.clientAvatar}
                          />
                        ) : (
                          <View style={styles.clientAvatarPlaceholder}>
                            <Ionicons name="person" size={20} color="#FFFFFF" />
                          </View>
                        )}
                        <View style={styles.clientInfo}>
                          <Text style={styles.clientName}>
                            {req.client_name}
                          </Text>
                          <Text style={styles.requestDate}>
                            {new Date(req.created_at).toLocaleDateString(
                              undefined,
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              },
                            )}
                          </Text>
                        </View>
                      </View>

                      {req.price_offered && (
                        <View style={styles.priceTag}>
                          <Ionicons
                            name="cash-outline"
                            size={16}
                            color="#059669"
                          />
                          <Text style={styles.priceText}>
                            Offered: ₱{formatK(req.price_offered)}
                          </Text>
                        </View>
                      )}

                      {req.message ? (
                        <View style={styles.messageBox}>
                          <Text style={styles.messageText}>{req.message}</Text>
                        </View>
                      ) : (
                        <Text style={styles.noMessage}>
                          No additional message provided.
                        </Text>
                      )}

                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={styles.chatBtn}
                          onPress={() => handleChatClient(req)}
                        >
                          <Ionicons
                            name="chatbubble-outline"
                            size={18}
                            color="#FFFFFF"
                          />
                          <Text style={styles.chatBtnText}>Chat Client</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.approveBtn,
                            approvingId === req.id && styles.btnDisabled,
                          ]}
                          onPress={() => handleApprove(req.id)}
                          disabled={approvingId === req.id}
                        >
                          {approvingId === req.id ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <>
                              <Ionicons
                                name="checkmark-circle-outline"
                                size={18}
                                color="#FFFFFF"
                              />
                              <Text style={styles.approveBtnText}>Approve</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  headerSection: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 4,
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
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

  designGroup: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  designHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F9FAFB",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  designThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#E5E7EB",
  },
  designThumbnailPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
  },
  designHeaderContent: { flex: 1, marginLeft: 12 },
  designTitle: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
  },
  requestCount: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginTop: 4,
  },
  requestsList: { padding: 16 },
  clientCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  clientHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  clientAvatar: { width: 40, height: 40, borderRadius: 20 },
  clientAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
  },
  clientInfo: { marginLeft: 12, flex: 1 },
  clientName: { fontSize: 15, fontFamily: "Inter-SemiBold", color: "#111827" },
  requestDate: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#9CA3AF",
    marginTop: 2,
  },

  priceTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: "flex-start",
    marginBottom: 12,
    gap: 6,
  },
  priceText: { fontSize: 13, fontFamily: "Inter-SemiBold", color: "#059669" },

  messageBox: {
    backgroundColor: "#F9FAFB",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#22B8B2",
  },
  messageText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    fontStyle: "italic",
  },
  noMessage: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#9CA3AF",
    marginBottom: 16,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  chatBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#1F3A5F",
    gap: 6,
  },
  chatBtnText: {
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
    backgroundColor: "#10B981",
    gap: 6,
  },
  approveBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  btnDisabled: { opacity: 0.6 },
});
