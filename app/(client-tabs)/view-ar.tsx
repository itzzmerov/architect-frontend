import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../../utils/api";
import ARModelViewer from "../../components/ARModelViewer";

export default function ClientViewARScreen() {
  const { modelUrl, projectTitle } = useLocalSearchParams();
  const router = useRouter();

  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!modelUrl) {
      const fetchProjects = async () => {
        try {
          const response = await api.get(
            "projects/client/requests/?status=completed",
          );

          const projectsArray = Array.isArray(response.data)
            ? response.data
            : response.data.results || [];
          const arProjects = projectsArray.filter(
            (p: any) => p.design_file && String(p.design_file).trim() !== "",
          );
          setProjects(arProjects);
        } catch (error) {
          console.error("Error fetching AR projects:", error);
          Alert.alert("Error", "Failed to load projects.");
        } finally {
          setLoading(false);
        }
      };
      fetchProjects();
    }
  }, [modelUrl]);

  if (modelUrl) {
    return (
      <ARModelViewer
        modelUrl={modelUrl as string}
        projectTitle={projectTitle as string}
      />
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
          <Text style={styles.loadingText}>Loading AR Projects...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AR Gallery</Text>
        <View style={{ width: 24 }} />
      </View>

      {projects.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cube-outline" size={64} color="#D1D5DB" />
          <Text style={styles.emptyText}>
            No completed projects with 3D models yet.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollViewList}
          showsVerticalScrollIndicator={false}
        >
          {projects.map((project) => (
            <TouchableOpacity
              key={project.id}
              style={styles.projectCard}
              onPress={() =>
                router.push({
                  pathname: "/(client-tabs)/view-ar",
                  params: {
                    modelUrl: project.design_file,
                    projectTitle: project.project_title,
                  },
                })
              }
            >
              {project.cover_image ? (
                <Image
                  source={{ uri: project.cover_image }}
                  style={styles.cardImage}
                />
              ) : (
                <View style={styles.cardImagePlaceholder}>
                  <Ionicons name="home-outline" size={32} color="#9CA3AF" />
                </View>
              )}
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {project.project_title}
                </Text>
                <View style={styles.viewArBadge}>
                  <Ionicons name="cube" size={16} color="#FFFFFF" />
                  <Text style={styles.viewArBadgeText}>View in AR</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
  },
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
  scrollViewList: { flex: 1 },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    textAlign: "center",
  },
  projectCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardImage: { width: "100%", height: 160, backgroundColor: "#F3F4F6" },
  cardImagePlaceholder: {
    width: "100%",
    height: 160,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  cardContent: { padding: 16 },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 8,
  },
  viewArBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#22B8B2",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  viewArBadgeText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
