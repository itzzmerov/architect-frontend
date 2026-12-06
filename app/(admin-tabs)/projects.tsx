import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router"; // 🔧 Added useRouter
import { Ionicons } from "@expo/vector-icons";
import AdminHeader from "../../components/AdminHeader";
import AdminSideDrawer from "../../components/AdminSideDrawer";
import api from "../../utils/api";

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "in_progress", label: "In Progress" },
  { key: "pending_completion", label: "Pending Completion" },
  { key: "completed", label: "Completed" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
];

const getStatusColor = (status: string) => {
  switch (status) {
    case "pending":
      return { bg: "#FEF3C7", text: "#D97706" };
    case "accepted":
      return { bg: "#DBEAFE", text: "#2563EB" };
    case "in_progress":
      return { bg: "#E0E7FF", text: "#4F46E5" };
    case "pending_completion":
      return { bg: "#F3E8FF", text: "#9333EA" };
    case "completed":
      return { bg: "#D1FAE5", text: "#059669" };
    case "rejected":
      return { bg: "#FEE2E2", text: "#DC2626" };
    case "cancelled":
      return { bg: "#F3F4F6", text: "#6B7280" };
    default:
      return { bg: "#F3F4F6", text: "#6B7280" };
  }
};

export default function AdminProjectsScreen() {
  const router = useRouter(); // 🔧 Initialize router
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, [activeTab]);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const statusParam = activeTab === "all" ? "" : `?status=${activeTab}`;
      const response = await api.get(`projects/admin/projects/${statusParam}`);
      setProjects(response.data);
    } catch (error) {
      console.error("Failed to fetch projects:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderHeader = () => (
    <View style={styles.stickyHeaderContainer}>
      <View style={styles.headerSection}>
        <Text style={styles.pageTitle}>Projects</Text>
        <Text style={styles.pageSubtitle}>
          Overview of all client requests and active projects.
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsContainer}
        contentContainerStyle={styles.tabsContent}
      >
        {STATUS_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderProjectCard = ({ item }: { item: any }) => {
    const statusStyle = getStatusColor(item.status);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          router.push({
            pathname: "/(admin-tabs)/project-detail/[id]",
            params: { id: item.id },
          })
        }
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.projectTitle} numberOfLines={1}>
            {item.project_title}
          </Text>
          <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.badgeText, { color: statusStyle.text }]}>
              {item.status.replace("_", " ").toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <Ionicons name="person-outline" size={16} color="#6B7280" />
          <Text style={styles.value}>Client: {item.client_name}</Text>
        </View>

        <View style={styles.cardBody}>
          <Ionicons name="construct-outline" size={16} color="#6B7280" />
          <Text style={styles.value}>
            Designer: {item.designer_name || "Unassigned"}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>
            Submitted: {new Date(item.date_submitted).toLocaleDateString()}
          </Text>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </View>
      </TouchableOpacity>
    );
  };

  const listData = [
    { id: "header" },
    ...(projects.length > 0 ? projects : [{ id: "empty" }]),
  ];

  const renderItem = ({ item }: { item: any }) => {
    if (item.id === "header") return renderHeader();
    if (item.id === "empty") {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="folder-open-outline" size={48} color="#D1D5DB" />
          <Text style={styles.emptyText}>No projects found.</Text>
        </View>
      );
    }
    return (
      <View style={{ marginBottom: 12 }}>{renderProjectCard({ item })}</View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
      <AdminSideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {loading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          stickyHeaderIndices={[0]}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* 🔧 REMOVED: All Modal code has been deleted as it is no longer needed */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  listContent: { padding: 20, paddingBottom: 40 },
  stickyHeaderContainer: {
    backgroundColor: "#F8F9FB",
    paddingTop: 10,
    paddingBottom: 10,
  },
  headerSection: { marginBottom: 16 },
  pageTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 4,
  },
  pageSubtitle: { fontSize: 14, fontFamily: "Inter-Regular", color: "#6B7280" },
  tabsContainer: { marginBottom: 10 },
  tabsContent: { paddingRight: 20 },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: "#E5E7EB",
    marginRight: 10,
    justifyContent: "center",
    minHeight: 44,
  },
  tabActive: { backgroundColor: "#1F3A5F" },
  tabText: { fontSize: 13, fontFamily: "Inter-Regular", color: "#6B7280" },
  tabTextActive: { fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  projectTitle: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    flex: 1,
    marginRight: 10,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 10, fontFamily: "Inter-SemiBold" },
  cardBody: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  value: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    marginLeft: 8,
    flex: 1,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 12,
    marginTop: 4,
  },
  dateText: { fontSize: 12, fontFamily: "Inter-Regular", color: "#9CA3AF" },
  loadingOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8F9FB",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 12,
  },
});
