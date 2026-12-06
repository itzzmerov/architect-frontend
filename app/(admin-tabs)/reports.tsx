import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import AdminHeader from "../../components/AdminHeader";
import AdminSideDrawer from "../../components/AdminSideDrawer";
import api from "../../utils/api";
import { useAuthStore } from "../../store/authStore"; // Adjust path if needed

const REPORTS = [
  {
    id: "users",
    title: "User Directory",
    description:
      "Export a complete list of all registered clients and designers, including their verification status.",
    icon: "people",
    color: "#3B82F6",
  },
  {
    id: "projects",
    title: "Project Overview",
    description:
      "Export all design requests with details on clients, assigned designers, status, and budgets.",
    icon: "briefcase",
    color: "#22B8B2",
  },
];

export default function AdminReportsScreen() {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  // Get auth token to pass to the download request
  const token = useAuthStore((state: any) => state.token);

  const handleDownload = async (reportId: string, format: "csv" | "xlsx") => {
    setDownloading(`${reportId}-${format}`);
    try {
      const baseUrl = api.defaults.baseURL;
      const downloadUrl = `${baseUrl}/projects/admin/reports/${reportId}/?format=${format}`;

      // Use cacheDirectory from the legacy import
      const fileUri =
        FileSystem.cacheDirectory +
        `architect_report_${reportId}_${Date.now()}.${format}`;

      // Download the file with authorization headers
      const { uri } = await FileSystem.downloadAsync(downloadUrl, fileUri, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Share/Save the file to the device
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      } else {
        Alert.alert("Success", `Report saved to: ${uri}`);
      }
    } catch (error) {
      console.error("Download error:", error);
      Alert.alert("Error", "Failed to download the report. Please try again.");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
      <AdminSideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerSection}>
          <Text style={styles.headerTitle}>Reports</Text>
          <Text style={styles.headerSubtitle}>
            Generate and export system analytics as CSV or Excel files.
          </Text>
        </View>

        {REPORTS.map((report) => (
          <View key={report.id} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: `${report.color}15` },
                ]}
              >
                <Ionicons
                  name={report.icon as any}
                  size={28}
                  color={report.color}
                />
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>{report.title}</Text>
                <Text style={styles.cardDescription}>{report.description}</Text>
              </View>
            </View>

            <View style={styles.downloadButtons}>
              <TouchableOpacity
                style={styles.downloadBtn}
                onPress={() => handleDownload(report.id, "csv")}
                disabled={!!downloading}
              >
                {downloading === `${report.id}-csv` ? (
                  <ActivityIndicator size="small" color="#1F3A5F" />
                ) : (
                  <>
                    <Ionicons name="document-text" size={18} color="#1F3A5F" />
                    <Text style={styles.downloadBtnText}>CSV</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.downloadBtn, styles.excelBtn]}
                onPress={() => handleDownload(report.id, "xlsx")}
                disabled={!!downloading}
              >
                {downloading === `${report.id}-xlsx` ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="file-tray-full" size={18} color="#FFFFFF" />
                    <Text
                      style={[styles.downloadBtnText, { color: "#FFFFFF" }]}
                    >
                      Excel
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  headerSection: { marginBottom: 24 },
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

  // Report Card Styles
  reportCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", marginBottom: 20 },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  cardText: { flex: 1, justifyContent: "center" },
  cardTitle: {
    fontSize: 18,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    lineHeight: 18,
  },

  // Download Buttons
  downloadButtons: { flexDirection: "row", gap: 12 },
  downloadBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    gap: 8,
  },
  excelBtn: {
    backgroundColor: "#10B981", // Excel green
  },
  downloadBtnText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
  },
});
