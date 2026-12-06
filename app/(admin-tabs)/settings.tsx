import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
  TouchableWithoutFeedback,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../../store/authStore";
import AdminHeader from "../../components/AdminHeader";
import AdminSideDrawer from "../../components/AdminSideDrawer";
import api from "../../utils/api";

export default function AdminSettings() {
  const router = useRouter();
  const { logout, user } = useAuthStore();
  const [drawerVisible, setDrawerVisible] = useState(false);

  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get("projects/admin/settings/");
      setSettings(res.data);
    } catch (error) {
      console.error("Failed to fetch settings:", error);
      Alert.alert("Error", "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (type: string) => {
    setEditModal(type);
    if (type === "app") {
      setEditForm({
        app_name: settings.app_name,
        app_version: settings.app_version,
      });
    } else if (type === "terms") {
      setEditForm({ terms_and_conditions: settings.terms_and_conditions });
    } else if (type === "privacy") {
      setEditForm({ privacy_policy: settings.privacy_policy });
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await api.put("projects/admin/settings/", editForm);
      setSettings(res.data);
      setEditModal(null);
      Alert.alert("Success", "Settings updated successfully.");
    } catch (error) {
      Alert.alert(
        "Error",
        "Failed to update settings. Please check your input.",
      );
    } finally {
      setIsSaving(false);
    }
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
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
      <AdminSideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <View style={styles.contentContainer}>
        <Text style={styles.pageTitle}>Settings</Text>

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionTitle}>Application</Text>
          <View style={styles.settingsGroup}>
            <SettingsRow
              icon="information-circle-outline"
              label="App Information"
              value={`${settings.app_name} v${settings.app_version}`}
              onPress={() => openEditModal("app")}
            />
          </View>

          <Text style={styles.sectionTitle}>User Feedback & Reports</Text>
          <View style={styles.settingsGroup}>
            <SettingsRow
              icon="chatbubble-ellipses-outline"
              label="Feedback & Reports"
              value="View all"
              onPress={() => router.push("/(admin-tabs)/feedback")}
            />
          </View>

          <Text style={styles.sectionTitle}>Legal & Policies</Text>
          <View style={styles.settingsGroup}>
            <SettingsRow
              icon="document-text-outline"
              label="Terms & Conditions"
              value="Tap to edit"
              onPress={() => openEditModal("terms")}
            />
            <SettingsRow
              icon="shield-checkmark-outline"
              label="Privacy Policy"
              value="Tap to edit"
              onPress={() => openEditModal("privacy")}
            />
          </View>

          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.settingsGroup}>
            <SettingsRow icon="person-outline" label="Profile Information" />
            <SettingsRow icon="lock-closed-outline" label="Change Password" />
          </View>

          {user && (
            <View style={styles.userInfoCard}>
              <Ionicons name="checkmark-circle" size={20} color="#22B8B2" />
              <Text style={styles.userInfoText}>
                Logged in as{" "}
                <Text style={styles.userRole}>{user.username}</Text>
              </Text>
            </View>
          )}
        </ScrollView>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={!!editModal}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModal(null)}
      >
        <TouchableWithoutFeedback onPress={() => setEditModal(null)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>
                    {editModal === "app"
                      ? "Edit App Info"
                      : editModal === "terms"
                        ? "Edit Terms & Conditions"
                        : "Edit Privacy Policy"}
                  </Text>
                  <TouchableOpacity onPress={() => setEditModal(null)}>
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.modalScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {editModal === "app" && (
                    <>
                      <InputGroup
                        label="App Name"
                        value={editForm.app_name}
                        onChangeText={(t: string) =>
                          setEditForm({ ...editForm, app_name: t })
                        }
                      />
                      <InputGroup
                        label="Version"
                        value={editForm.app_version}
                        onChangeText={(t: string) =>
                          setEditForm({ ...editForm, app_version: t })
                        }
                      />
                    </>
                  )}
                  {editModal === "terms" && (
                    <InputGroup
                      label="Terms & Conditions"
                      value={editForm.terms_and_conditions}
                      onChangeText={(t: string) =>
                        setEditForm({ ...editForm, terms_and_conditions: t })
                      }
                      multiline
                    />
                  )}
                  {editModal === "privacy" && (
                    <InputGroup
                      label="Privacy Policy"
                      value={editForm.privacy_policy}
                      onChangeText={(t: string) =>
                        setEditForm({ ...editForm, privacy_policy: t })
                      }
                      multiline
                    />
                  )}
                </ScrollView>

                <TouchableOpacity
                  style={[styles.saveBtn, isSaving && styles.btnDisabled]}
                  onPress={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>Save Changes</Text>
                  )}
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const SettingsRow = ({
  icon,
  label,
  value,
  onPress,
}: {
  icon: string;
  label: string;
  value?: string;
  onPress?: () => void;
}) => (
  <TouchableOpacity
    style={styles.settingsRow}
    activeOpacity={0.7}
    onPress={onPress}
  >
    <View style={styles.rowLeft}>
      <Ionicons name={icon as any} size={22} color="#6B7280" />
      <Text style={styles.rowLabel}>{label}</Text>
    </View>
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {value && (
        <Text style={styles.rowValue} numberOfLines={1}>
          {value}
        </Text>
      )}
      <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
    </View>
  </TouchableOpacity>
);

const InputGroup = ({
  label,
  value,
  onChangeText,
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  multiline?: boolean;
}) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput
      style={[styles.input, multiline && styles.multilineInput]}
      value={value || ""}
      onChangeText={onChangeText}
      multiline={multiline}
      numberOfLines={multiline ? 8 : 1}
      textAlignVertical="top"
    />
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  contentContainer: { flex: 1, padding: 20 },
  pageTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 20,
  },
  scrollView: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
    textTransform: "uppercase",
    marginTop: 20,
    marginBottom: 10,
    marginLeft: 4,
  },
  settingsGroup: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  rowLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  rowLabel: {
    fontSize: 15,
    fontFamily: "Inter-Regular",
    color: "#111827",
    marginLeft: 16,
  },
  rowValue: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginRight: 8,
    maxWidth: 150,
  },
  userInfoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDFA",
    padding: 16,
    borderRadius: 12,
    marginTop: 30,
    borderWidth: 1,
    borderColor: "#CCFBF1",
  },
  userInfoText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#0F766E",
    marginLeft: 10,
  },
  userRole: { fontFamily: "Inter-SemiBold" },
  logoutBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#EF4444",
    paddingVertical: 16,
    borderRadius: 30,
    marginTop: 20,
    gap: 8,
  },
  logoutText: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter-SemiBold" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    width: "90%",
    maxHeight: "80%",
    borderRadius: 16,
    padding: 24,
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
  modalScroll: { marginBottom: 20 },
  inputGroup: { marginBottom: 16 },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    backgroundColor: "#F9FAFB",
  },
  multilineInput: { minHeight: 150, textAlignVertical: "top" },
  saveBtn: {
    backgroundColor: "#22B8B2",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { fontSize: 15, fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  btnDisabled: { opacity: 0.6 },
});
