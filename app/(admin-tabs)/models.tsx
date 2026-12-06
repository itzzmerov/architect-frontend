import React, { useState } from "react";
import { View, Text, StyleSheet, FlatList, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AdminHeader from "../../components/AdminHeader";
import AdminSideDrawer from "../../components/AdminSideDrawer";

const dummyModels = [
  { id: "1", name: "Modern Villa Exterior", project: "Beachside Villa" },
  { id: "2", name: "Living Room Layout", project: "Downtown Condo" },
  { id: "3", name: "Kitchen 3D Render", project: "Modern Family Home" },
  { id: "4", name: "Roof Structure", project: "Beachside Villa" },
];

export default function ModelsScreen() {
  const [drawerVisible, setDrawerVisible] = useState(false);

  const renderModel = ({ item }: { item: any }) => (
    <View style={styles.modelCard}>
      <View style={styles.imagePlaceholder}>
        <Ionicons name="cube" size={40} color="#D1D5DB" />
      </View>
      <View style={styles.modelInfo}>
        <Text style={styles.modelName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.modelProject} numberOfLines={1}>
          {item.project}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
      <AdminSideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <FlatList
        data={dummyModels}
        keyExtractor={(item) => item.id}
        renderItem={renderModel}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>3D Models</Text>
            <Text style={styles.subtitle}>
              Repository of all 3D models created by designers.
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
  columnWrapper: { justifyContent: "space-between", marginBottom: 16 },
  header: { marginBottom: 20 },
  title: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 4,
  },
  subtitle: { fontSize: 14, fontFamily: "Inter-Regular", color: "#6B7280" },
  modelCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  imagePlaceholder: {
    height: 120,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  modelInfo: { padding: 12 },
  modelName: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 4,
  },
  modelProject: { fontSize: 12, fontFamily: "Inter-Regular", color: "#6B7280" },
});
