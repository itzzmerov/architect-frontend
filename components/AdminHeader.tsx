import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../utils/api";

interface Notification {
  id: number;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface AdminHeaderProps {
  onMenuPress: () => void;
}

export default function AdminHeader({ onMenuPress }: AdminHeaderProps) {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] =
    useState<Notification | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  // Fetch unread count on focus and every 30 seconds
  useFocusEffect(
    useCallback(() => {
      fetchUnreadCount();

      const intervalId = setInterval(() => {
        fetchUnreadCount();
      }, 30000);

      return () => clearInterval(intervalId);
    }, []),
  );

  useEffect(() => {
    if (showDropdown) {
      fetchNotifications();
    }
  }, [showDropdown]);

  const fetchUnreadCount = async () => {
    try {
      const response = await api.get("projects/notifications/unread-count/");
      setUnreadCount(response.data.count);
    } catch (error) {
      console.error("Error fetching unread count:", error);
    }
  };

  const fetchNotifications = async () => {
    setLoadingNotifications(true);
    try {
      const response = await api.get("projects/notifications/?limit=5");
      setNotifications(response.data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleBellPress = () => {
    setShowDropdown(!showDropdown);
  };

  const handleNotificationClick = async (notification: Notification) => {
    setSelectedNotification(notification);
    setShowDropdown(false);
    setShowDetailModal(true);

    if (!notification.is_read) {
      try {
        await api.post(`projects/notifications/${notification.id}/mark-read/`);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notification.id ? { ...n, is_read: true } : n,
          ),
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
    }
  };

  const handleViewAll = () => {
    setShowDropdown(false);
    router.push("/(admin-tabs)/notifications");
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <View style={styles.headerContainer}>
      {/* Left: Hamburger Menu */}
      <TouchableOpacity
        style={styles.iconButton}
        onPress={onMenuPress}
        activeOpacity={0.7}
      >
        <Ionicons name="menu" size={28} color="#1F3A5F" />
      </TouchableOpacity>

      {/* Center: ARchitect Logo */}
      <View style={styles.logoContainer}>
        <Text style={styles.logoText}>
          <Text style={styles.logoAR}>AR</Text>
          <Text style={styles.logoChitect}>chitect</Text>
        </Text>
      </View>

      {/* Right: Notifications Bell */}
      <TouchableOpacity
        style={styles.notificationButton}
        onPress={handleBellPress}
        activeOpacity={0.7}
      >
        <Ionicons name="notifications-outline" size={26} color="#1F3A5F" />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Notification Dropdown Modal */}
      <Modal
        visible={showDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDropdown(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowDropdown(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.dropdownContainer}>
                <View style={styles.dropdownHeader}>
                  <Text style={styles.dropdownTitle}>Notifications</Text>
                  <TouchableOpacity onPress={handleViewAll}>
                    <Text style={styles.viewAllText}>View All</Text>
                  </TouchableOpacity>
                </View>

                {loadingNotifications ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#22B8B2" />
                  </View>
                ) : notifications.length === 0 ? (
                  <View style={styles.emptyDropdown}>
                    <Ionicons
                      name="notifications-off-outline"
                      size={32}
                      color="#D1D5DB"
                    />
                    <Text style={styles.emptyText}>No notifications yet</Text>
                  </View>
                ) : (
                  <ScrollView
                    style={styles.notificationsList}
                    showsVerticalScrollIndicator={false}
                  >
                    {notifications.map((notif) => (
                      <TouchableOpacity
                        key={notif.id}
                        style={[
                          styles.notifItem,
                          !notif.is_read && styles.notifItemUnread,
                        ]}
                        onPress={() => handleNotificationClick(notif)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.notifIcon}>
                          <Ionicons
                            name="notifications"
                            size={18}
                            color={notif.is_read ? "#6B7280" : "#22B8B2"}
                          />
                        </View>
                        <View style={styles.notifContent}>
                          <Text
                            style={[
                              styles.notifMessage,
                              !notif.is_read && styles.notifMessageUnread,
                            ]}
                            numberOfLines={2}
                          >
                            {notif.message}
                          </Text>
                          <Text style={styles.notifTime}>
                            {formatDate(notif.created_at)}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Notification Detail Modal */}
      <Modal
        visible={showDetailModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowDetailModal(false)}>
          <View style={styles.detailModalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.detailModalContainer}>
                <View style={styles.detailHeader}>
                  <View style={styles.detailIcon}>
                    <Ionicons name="notifications" size={24} color="#22B8B2" />
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowDetailModal(false)}
                    style={styles.closeButton}
                  >
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.detailContent}
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={styles.detailMessage}>
                    {selectedNotification?.message}
                  </Text>
                  <Text style={styles.detailTime}>
                    {selectedNotification &&
                      formatDate(selectedNotification.created_at)}
                  </Text>
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    zIndex: 10,
  },
  iconButton: { padding: 4, width: 40, alignItems: "center" },
  logoContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  logoText: {
    fontSize: 26,
    fontFamily: "Montserrat-ExtraBold",
    letterSpacing: 0.5,
  },
  logoAR: { color: "#22B8B2" },
  logoChitect: { color: "#1F3A5F" },
  notificationButton: {
    position: "relative",
    padding: 4,
    width: 40,
    alignItems: "center",
  },
  badge: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: "#EF4444",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: { fontSize: 11, fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: 80,
    paddingRight: 20,
  },
  dropdownContainer: {
    width: 320,
    maxHeight: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    overflow: "hidden",
  },
  dropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  dropdownTitle: {
    fontSize: 16,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  viewAllText: { fontSize: 13, fontFamily: "Inter-SemiBold", color: "#22B8B2" },
  loadingContainer: { padding: 40, alignItems: "center" },
  emptyDropdown: { padding: 40, alignItems: "center" },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginTop: 8,
  },
  notificationsList: { maxHeight: 340 },
  notifItem: {
    flexDirection: "row",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  notifItemUnread: { backgroundColor: "#F0FDFA" },
  notifIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  notifContent: { flex: 1 },
  notifMessage: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#111827",
    marginBottom: 4,
  },
  notifMessageUnread: { fontFamily: "Inter-SemiBold" },
  notifTime: { fontSize: 11, fontFamily: "Inter-Regular", color: "#6B7280" },
  detailModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  detailModalContainer: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 15,
    overflow: "hidden",
  },
  detailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  detailIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F0FDFA",
    justifyContent: "center",
    alignItems: "center",
  },
  closeButton: { padding: 4 },
  detailContent: { padding: 20, maxHeight: 300 },
  detailMessage: {
    fontSize: 16,
    fontFamily: "Inter-Regular",
    color: "#111827",
    lineHeight: 24,
    marginBottom: 16,
  },
  detailTime: { fontSize: 13, fontFamily: "Inter-Regular", color: "#6B7280" },
});
