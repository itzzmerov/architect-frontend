import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../utils/api";
import { useAuthStore } from "../store/authStore";

interface Notification {
  id: number;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] =
    useState<Notification | null>(null);

  // 🔧 FIX 1 & 2: Use useFocusEffect with isMounted pattern.
  // This satisfies the linter, prevents memory leaks, and refreshes data when the screen is focused.
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;

      const fetchNotifications = async () => {
        try {
          const response = await api.get("projects/notifications/");
          if (isMounted) {
            setNotifications(response.data);
          }
        } catch (error) {
          console.error("Error fetching notifications:", error);
        } finally {
          if (isMounted) {
            setLoading(false);
          }
        }
      };

      fetchNotifications();

      return () => {
        isMounted = false;
      };
    }, []),
  );

  // 🔧 NEW: Mark All as Read function
  const handleMarkAllAsRead = async () => {
    setIsMarkingAllRead(true);
    try {
      await api.post("projects/notifications/mark-read/");
      // Update local state to reflect all read
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
    } finally {
      setIsMarkingAllRead(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    setSelectedNotification(notification);
    setShowDetailModal(true);

    // Mark as read if it's unread
    if (!notification.is_read) {
      try {
        await api.post(`projects/notifications/${notification.id}/mark-read/`);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notification.id ? { ...n, is_read: true } : n,
          ),
        );
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
    }
  };

  // 🔧 FIX 3: Use router.back() to safely return to the previous screen
  const handleBack = () => {
    router.back();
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
        year: "numeric",
      });
    }
  };

  const hasUnread = notifications.some((n) => !n.is_read);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>

        {/* 🔧 NEW: Mark All as Read Button (Only shows if there are unread notifications) */}
        {hasUnread ? (
          <TouchableOpacity
            onPress={handleMarkAllAsRead}
            disabled={isMarkingAllRead}
            style={styles.markAllBtn}
          >
            {isMarkingAllRead ? (
              <ActivityIndicator size="small" color="#22B8B2" />
            ) : (
              <Text style={styles.markAllText}>Mark all read</Text>
            )}
          </TouchableOpacity>
        ) : (
          <View
            style={{ width: 24 }}
          /> /* Placeholder to keep title perfectly centered */
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {notifications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="notifications-off-outline"
                size={64}
                color="#D1D5DB"
              />
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptySubtitle}>
                You will see updates about your design requests here
              </Text>
            </View>
          ) : (
            notifications.map((notif) => (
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
                    size={20}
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
                {!notif.is_read && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            ))
          )}
          <View style={{ height: 50 }} />
        </ScrollView>
      )}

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
                  <View style={styles.detailTimeContainer}>
                    <Ionicons name="time-outline" size={14} color="#6B7280" />
                    <Text style={styles.detailTime}>
                      {selectedNotification &&
                        formatDate(selectedNotification.created_at)}
                    </Text>
                  </View>
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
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

  // 🔧 NEW: Styles for Mark All Read button
  markAllBtn: {
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 80,
  },
  markAllText: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
  },

  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    textAlign: "center",
    paddingHorizontal: 40,
  },
  notifItem: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
  },
  notifItemUnread: {
    borderColor: "#22B8B2",
    backgroundColor: "#F0FDFA",
  },
  notifIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  notifContent: { flex: 1 },
  notifMessage: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
    marginBottom: 4,
  },
  notifMessageUnread: {
    fontFamily: "Inter-SemiBold",
  },
  notifTime: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22B8B2",
    marginLeft: 8,
  },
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
  closeButton: {
    padding: 4,
  },
  detailContent: {
    padding: 20,
    maxHeight: 400,
  },
  detailMessage: {
    fontSize: 16,
    fontFamily: "Inter-Regular",
    color: "#111827",
    lineHeight: 24,
    marginBottom: 20,
  },
  detailTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  detailTime: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginLeft: 6,
  },
});
