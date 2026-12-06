import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuthStore } from "../store/authStore";

interface AdminSideDrawerProps {
  visible: boolean;
  onClose: () => void;
}

const menuItems = [
  { name: "Dashboard", icon: "grid", route: "/(admin-tabs)/" },
  { name: "Users", icon: "people", route: "/(admin-tabs)/users" },
  {
    name: "Designers",
    icon: "construct",
    route: "/(admin-tabs)/users?tab=designer",
  },
  { name: "Projects", icon: "briefcase", route: "/(admin-tabs)/projects" },
  { name: "3D Models", icon: "cube", route: "/(admin-tabs)/models" },
  { name: "Reports", icon: "document-text", route: "/(admin-tabs)/reports" },
  { name: "Settings", icon: "settings", route: "/(admin-tabs)/settings" },
];

export default function AdminSideDrawer({
  visible,
  onClose,
}: AdminSideDrawerProps) {
  const router = useRouter();
  const { logout } = useAuthStore();

  const handleNavigation = (route: string) => {
    router.push(route as any);
    onClose();
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/landing");
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay} />
      </TouchableWithoutFeedback>

      <View style={styles.drawerContainer}>
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerTitle}>
            <Text style={{ color: "#22B8B2" }}>AR</Text>chitect
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.drawerContent}
          showsVerticalScrollIndicator={false}
        >
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={() => handleNavigation(item.route)}
              activeOpacity={0.7}
            >
              <Ionicons name={item.icon as any} size={22} color="#FFFFFF" />
              <Text style={styles.menuItemText}>{item.name}</Text>
            </TouchableOpacity>
          ))}

          <View style={styles.logoutContainer}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <Ionicons name="log-out-outline" size={22} color="#EF4444" />
              <Text style={[styles.menuItemText, { color: "#EF4444" }]}>
                Logout
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  drawerContainer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 280,
    backgroundColor: "#1F3A5F",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
    paddingTop: 50,
  },
  drawerTitle: {
    fontSize: 22,
    fontFamily: "Montserrat-ExtraBold",
    color: "#FFFFFF",
  },
  closeButton: {
    padding: 4,
  },
  drawerContent: {
    flex: 1,
    paddingVertical: 10,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  menuItemText: {
    fontSize: 16,
    fontFamily: "Inter-Regular",
    color: "#FFFFFF",
    marginLeft: 16,
  },
  logoutContainer: {
    marginTop: "auto",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
    paddingBottom: 20,
  },
});
