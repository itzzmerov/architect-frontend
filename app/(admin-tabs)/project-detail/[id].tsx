import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../../../utils/api";
import { formatBudget } from "../../../utils/formatters";

export default function AdminProjectDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProject();
  }, [id]);

  const fetchProject = async () => {
    try {
      // Use the existing detail endpoint, which now allows admins thanks to the backend fix
      const response = await api.get(`projects/client/requests/${id}/`);
      setProject(response.data);
    } catch (error) {
      console.error("Failed to fetch project details:", error);
      Alert.alert("Error", "Failed to load project details.");
    } finally {
      setLoading(false);
    }
  };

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

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.push("/(admin-tabs)/projects")}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Project Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      </SafeAreaView>
    );
  }

  if (!project) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Project Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text>Project not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const statusColor = getStatusColor(project.status);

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
          {project.cover_image ? (
            <Image
              source={{ uri: project.cover_image }}
              style={styles.coverImage}
            />
          ) : (
            <View style={styles.coverImagePlaceholder}>
              <Ionicons name="home-outline" size={64} color="#D1D5DB" />
            </View>
          )}
          <View
            style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}
          >
            <Text style={[styles.statusBadgeText, { color: statusColor.text }]}>
              {project.status.replace("_", " ").toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.projectTitle}>{project.project_title}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>People</Text>
          <DetailRow icon="person" label="Client" value={project.client_name} />
          <DetailRow
            icon="construct"
            label="Designer"
            value={project.designer_name || "Unassigned"}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>House Details</Text>
          <DetailRow
            icon="home"
            label="Type"
            value={project.house_type?.replace("_", " ")}
          />
          <DetailRow
            icon="layers"
            label="Storeys / Rooms"
            value={`${project.num_storeys} / ${project.num_rooms}`}
          />
          <DetailRow
            icon="resize"
            label="Floor Area"
            value={`${project.floor_area} sqm`}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lot Information</Text>
          <DetailRow
            icon="map"
            label="Location"
            value={project.location_address}
          />
          <DetailRow
            icon="square"
            label="Lot Area"
            value={`${project.lot_area} sqm`}
          />
          {project.lot_classification && (
            <DetailRow
              icon="pin"
              label="Classification"
              value={project.lot_classification}
            />
          )}
          {project.terrain_type && (
            <DetailRow
              icon="compass"
              label="Terrain"
              value={project.terrain_type?.replace("_", " ")}
            />
          )}
          {project.zoning_type && (
            <DetailRow
              icon="business"
              label="Zoning"
              value={project.zoning_type}
            />
          )}
          {project.has_hoa_rules && (
            <View style={styles.hoaBox}>
              <Text style={styles.hoaTitle}>HOA Rules Apply</Text>
              <Text style={styles.hoaText}>
                {project.hoa_rules_details || "No specific details provided."}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Design & Budget</Text>
          <DetailRow
            icon="color-palette"
            label="Style"
            value={project.design_style?.replace("_", " ")}
          />
          {project.preferred_preferences && (
            <DetailRow
              icon="star"
              label="Features"
              value={project.preferred_preferences}
            />
          )}
          {(project.budget_min || project.budget_max) && (
            <DetailRow
              icon="cash"
              label="Budget"
              value={`₱${formatBudget(project.budget_min || 0)} - ₱${formatBudget(project.budget_max || 0)}`}
            />
          )}
          {project.target_completion_date && (
            <DetailRow
              icon="calendar"
              label="Target Date"
              value={project.target_completion_date}
            />
          )}
        </View>

        {project.additional_notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Notes</Text>
            <Text style={styles.notesText}>{project.additional_notes}</Text>
          </View>
        )}

        {project.status === "cancelled" && project.cancellation_reason && (
          <View
            style={[
              styles.section,
              { borderLeftWidth: 4, borderLeftColor: "#EF4444" },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: "#EF4444" }]}>
              Cancellation Reason
            </Text>
            <Text style={styles.notesText}>{project.cancellation_reason}</Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const DetailRow = ({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) => (
  <View style={styles.detailRow}>
    <Ionicons
      name={icon as any}
      size={18}
      color="#6B7280"
      style={styles.detailIcon}
    />
    <View style={styles.detailTextContainer}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || "—"}</Text>
    </View>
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
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    marginBottom: 16,
    textTransform: "uppercase",
  },
  detailRow: { flexDirection: "row", marginBottom: 12 },
  detailIcon: { marginTop: 2, marginRight: 12 },
  detailTextContainer: { flex: 1 },
  detailLabel: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 2,
  },
  detailValue: { fontSize: 15, fontFamily: "Inter-SemiBold", color: "#111827" },
  hoaBox: {
    backgroundColor: "#FEF3C7",
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  hoaTitle: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#D97706",
    marginBottom: 4,
  },
  hoaText: { fontSize: 13, fontFamily: "Inter-Regular", color: "#92400E" },
  notesText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    lineHeight: 20,
  },
});
