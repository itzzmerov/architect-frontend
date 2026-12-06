import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import AdminHeader from "../../components/AdminHeader";
import AdminSideDrawer from "../../components/AdminSideDrawer";
import api from "../../utils/api";

export default function AdminUsersScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<"client" | "designer">("client");
  const [users, setUsers] = useState<any[]>([]);
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifyModalVisible, setVerifyModalVisible] = useState(false);
  const [detailsUser, setDetailsUser] = useState<any>(null);

  useFocusEffect(
    useCallback(() => {
      fetchUsers();
      fetchPendingUsers();
    }, [activeTab]),
  );

  useEffect(() => {
    if (String(params.tab) === "designer") {
      setActiveTab("designer");
    } else {
      setActiveTab("client");
    }
  }, [params.tab]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get(
        `projects/admin/users/?role=${activeTab}&status=verified`,
      );
      setUsers(response.data);
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingUsers = async () => {
    try {
      const [clientsRes, designersRes] = await Promise.all([
        api.get("projects/admin/users/?status=pending&role=client"),
        api.get("projects/admin/users/?status=pending&role=designer"),
      ]);
      setPendingUsers([...clientsRes.data, ...designersRes.data]);
    } catch (error) {
      console.error("Failed to fetch pending users:", error);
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

  const UserCard = ({ user }: { user: any }) => {
    const badge = getStatusBadge(user.status);
    return (
      <TouchableOpacity
        style={styles.userCard}
        onPress={() => setDetailsUser(user)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.userName}>{user.name}</Text>
            <Text style={styles.userEmail}>{user.email}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.text }]}>
              {badge.label}
            </Text>
          </View>
        </View>
        <View style={styles.cardFooter}>
          <Text style={styles.cardMeta}>Joined: {user.joined}</Text>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
      <AdminSideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <View style={styles.contentContainer}>
        <View style={styles.headerSection}>
          <Text style={styles.pageTitle}>
            {activeTab === "designer" ? "Designers" : "Users"}
          </Text>
          <Text style={styles.pageSubtitle}>
            {activeTab === "designer"
              ? "Manage registered design professionals."
              : "Manage registered clients and designers."}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.verifyBtnWrapper}
          onPress={() => setVerifyModalVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
          <Text style={styles.verifyBtnText}>
            Pending Verifications{" "}
            {pendingUsers.length > 0 && `(${pendingUsers.length})`}
          </Text>
        </TouchableOpacity>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "client" && styles.tabActive]}
            onPress={() => {
              setActiveTab("client");
              router.push("/(admin-tabs)/users");
            }}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "client" && styles.tabTextActive,
              ]}
            >
              Clients
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "designer" && styles.tabActive]}
            onPress={() => {
              setActiveTab("designer");
              router.push("/(admin-tabs)/users?tab=designer");
            }}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "designer" && styles.tabTextActive,
              ]}
            >
              Designers
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#22B8B2" />
          </View>
        ) : users.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              No verified {activeTab === "designer" ? "designers" : "clients"}{" "}
              found.
            </Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {users.map((user) => (
              <UserCard key={user.id} user={user} />
            ))}
          </ScrollView>
        )}
      </View>

      {/* 1. Verification Queue Modal */}
      <Modal
        visible={verifyModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setVerifyModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setVerifyModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Pending Verifications</Text>
                  <TouchableOpacity
                    onPress={() => setVerifyModalVisible(false)}
                  >
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>
                {pendingUsers.length === 0 ? (
                  <View style={styles.emptyModal}>
                    <Ionicons
                      name="checkmark-circle"
                      size={48}
                      color="#10B981"
                    />
                    <Text style={styles.emptyModalText}>
                      All users are verified!
                    </Text>
                  </View>
                ) : (
                  <ScrollView style={styles.pendingList}>
                    {pendingUsers.map((user) => (
                      <View key={user.id} style={styles.pendingItem}>
                        <View style={styles.pendingInfo}>
                          <Text style={styles.pendingName}>{user.name}</Text>
                          <Text style={styles.pendingRole}>
                            {user.role === "designer" ? "Designer" : "Client"} •{" "}
                            {user.email}
                          </Text>
                        </View>
                        {/* 🔧 UPDATED: Navigate to the new dedicated page instead of opening a modal */}
                        <TouchableOpacity
                          style={styles.reviewBtn}
                          onPress={() => {
                            router.push({
                              pathname: "/(admin-tabs)/user-detail/[id]",
                              params: {
                                id: user.id,
                                userData: JSON.stringify(user),
                              },
                            });
                            setVerifyModalVisible(false);
                          }}
                        >
                          <Text style={styles.reviewBtnText}>Review</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* 2. User Details Modal (For Verified Users) */}
      <Modal
        visible={!!detailsUser}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailsUser(null)}
      >
        <TouchableWithoutFeedback onPress={() => setDetailsUser(null)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.detailsModalContent}>
                <View style={styles.detailsHeader}>
                  <Text style={styles.detailsTitle}>User Details</Text>
                  <TouchableOpacity onPress={() => setDetailsUser(null)}>
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>
                {detailsUser && (
                  <ScrollView showsVerticalScrollIndicator={false}>
                    <View style={styles.detailsAvatarContainer}>
                      <Text style={styles.detailsAvatarText}>
                        {detailsUser.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.detailsName}>{detailsUser.name}</Text>
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor: getStatusBadge(detailsUser.status)
                            .bg,
                          alignSelf: "center",
                          marginBottom: 20,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          { color: getStatusBadge(detailsUser.status).text },
                        ]}
                      >
                        {getStatusBadge(detailsUser.status).label}
                      </Text>
                    </View>
                    <DetailRow label="Email" value={detailsUser.email} />
                    <DetailRow label="Phone" value={detailsUser.phone} />
                    <DetailRow label="Joined" value={detailsUser.joined} />
                    {detailsUser.role === "designer" && (
                      <>
                        <DetailRow
                          label="Profession"
                          value={detailsUser.profession}
                        />
                        <DetailRow
                          label="Company"
                          value={detailsUser.company}
                        />
                      </>
                    )}
                  </ScrollView>
                )}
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  contentContainer: { flex: 1, padding: 20 },
  headerSection: { marginBottom: 16 },
  pageTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 4,
  },
  pageSubtitle: { fontSize: 14, fontFamily: "Inter-Regular", color: "#6B7280" },
  verifyBtnWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#22B8B2",
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 20,
    gap: 8,
    shadowColor: "#22B8B2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  verifyBtnText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  tabContainer: {
    flexDirection: "row",
    marginBottom: 20,
    backgroundColor: "#E5E7EB",
    borderRadius: 12,
    padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 8 },
  tabActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: { fontSize: 14, fontFamily: "Inter-Regular", color: "#6B7280" },
  tabTextActive: { fontFamily: "Inter-SemiBold", color: "#111827" },

  userCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#1F3A5F",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: { fontSize: 18, fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  cardInfo: { flex: 1 },
  userName: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 2,
  },
  userEmail: { fontSize: 13, fontFamily: "Inter-Regular", color: "#6B7280" },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 12,
  },
  cardMeta: { fontSize: 12, fontFamily: "Inter-Regular", color: "#9CA3AF" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 11, fontFamily: "Inter-SemiBold" },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter-Regular", color: "#6B7280" },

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
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  pendingList: { maxHeight: 400 },
  pendingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  pendingInfo: { flex: 1 },
  pendingName: { fontSize: 15, fontFamily: "Inter-SemiBold", color: "#111827" },
  pendingRole: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 2,
  },
  reviewBtn: {
    backgroundColor: "#1F3A5F",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  reviewBtnText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  emptyModal: { alignItems: "center", paddingVertical: 40 },
  emptyModalText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginTop: 12,
  },

  detailsModalContent: {
    backgroundColor: "#FFFFFF",
    margin: 20,
    borderRadius: 16,
    padding: 24,
  },
  detailsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  detailsTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  detailsAvatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#1F3A5F",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 12,
  },
  detailsAvatarText: {
    fontSize: 32,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  detailsName: {
    fontSize: 22,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    textAlign: "center",
    marginBottom: 8,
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
    width: 100,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    flex: 1,
  },
});
