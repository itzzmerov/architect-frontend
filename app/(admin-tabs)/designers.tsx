import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AdminHeader from "../../components/AdminHeader";
import AdminSideDrawer from "../../components/AdminSideDrawer";

const dummyDesigners = [
  {
    id: "1",
    name: "Engr. Carlos Bautista",
    specialty: "Architect",
    status: "Verified",
    projects: 12,
  },
  {
    id: "2",
    name: "Maria Santos",
    specialty: "Interior Designer",
    status: "Pending",
    projects: 0,
  },
  {
    id: "3",
    name: "Juan Dela Cruz",
    specialty: "Civil Engineer",
    status: "Verified",
    projects: 8,
  },
  {
    id: "4",
    name: "Ana Reyes",
    specialty: "Landscape Architect",
    status: "Rejected",
    projects: 0,
  },
];

export default function DesignersScreen() {
  const [drawerVisible, setDrawerVisible] = useState(false);

  const renderDesigner = ({ item }: { item: any }) => {
    const statusColor =
      item.status === "Verified"
        ? "#10B981"
        : item.status === "Pending"
          ? "#F59E0B"
          : "#EF4444";
    const bgColor =
      item.status === "Verified"
        ? "#D1FAE5"
        : item.status === "Pending"
          ? "#FEF3C7"
          : "#FEE2E2";

    return (
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.specialty}>
            {item.specialty} • {item.projects} Projects
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: bgColor }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {item.status}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
      <AdminSideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <FlatList
        data={dummyDesigners}
        keyExtractor={(item) => item.id}
        renderItem={renderDesigner}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Designers</Text>
            <Text style={styles.subtitle}>
              Manage and verify registered design professionals.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  listContent: { padding: 20, paddingBottom: 40 },
  header: { marginBottom: 20 },
  title: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 4,
  },
  subtitle: { fontSize: 14, fontFamily: "Inter-Regular", color: "#6B7280" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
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
  info: { flex: 1 },
  name: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 2,
  },
  specialty: { fontSize: 13, fontFamily: "Inter-Regular", color: "#6B7280" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 11, fontFamily: "Inter-SemiBold" },
});
