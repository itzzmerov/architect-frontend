import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../utils/api";

interface StickyHeaderProps {
  firstName: string;
  role: string;
  profilePicture?: string;
}

interface Notification {
  id: number;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function StickyHeader({
  firstName,
  role,
  profilePicture,
}: StickyHeaderProps) {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] =
    useState<Notification | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const bellPosition = useRef({ top: 0, right: 0 });

  const displayRole =
    role === "designer"
      ? "Designer"
      : role === "client"
        ? "Client"
        : role === "admin"
          ? "Admin"
          : role;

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

  const handleBellPress = (event: any) => {
    const { nativeEvent } = event;
    bellPosition.current = {
      top: nativeEvent.pageY - 60,
      right: 20,
    };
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
    if (role === "designer") {
      router.push("/(designer-tabs)/notifications");
    } else if (role === "admin") {
      // router.push("/(admin-tabs)/notifications");
    } else {
      router.push("/(client-tabs)/notifications");
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return "Just now";
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.userInfo}>
        {profilePicture ? (
          <Image source={{ uri: profilePicture }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}></View>
        )}
        <View style={styles.textContainer}>
          <Text style={styles.greeting}>Hi {firstName}!</Text>
          <Text style={styles.role}>{displayRole}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.notificationButton}
        onPress={handleBellPress}
        activeOpacity={0.7}
      >
        <Ionicons name="notifications-outline" size={28} color="#1F3A5F" />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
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
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  userInfo: { flexDirection: "row", alignItems: "center" },
  avatar: { width: 40, height: 40, borderRadius: 25, marginRight: 12 },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 25,
    backgroundColor: "#F59E0B",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  textContainer: { justifyContent: "center" },
  greeting: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#1F3A5F",
    marginBottom: -4,
  },
  role: { fontSize: 14, fontFamily: "Inter-Regular", color: "#6B7280" },
  notificationButton: { position: "relative", padding: 8 },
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
