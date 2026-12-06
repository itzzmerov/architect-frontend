import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../../utils/api";
import websocketService from "../../utils/websocket";
import { useAuthStore } from "../../store/authStore";
import StickyHeader from "../../components/StickyHeader";

interface Conversation {
  other_user_id: number;
  other_user_name: string;
  other_user_profile_picture: string | null;
  last_message: string;
  last_message_time: string;
  last_message_sender_id: number;
  unread_count: number;
}

export default function DesignerChatsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchConversations = async () => {
    try {
      const response = await api.get("projects/chat/conversations/");
      setConversations(response.data);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchConversations();
    }, []),
  );

  useEffect(() => {
    const handleNewMessageInList = (payload: any) => {
      const message = payload.message || payload.data || payload;

      if (String(message.receiver) === String(user?.id)) {
        setConversations((prev) => {
          const convIndex = prev.findIndex(
            (c) => String(c.other_user_id) === String(message.sender),
          );

          if (convIndex !== -1) {
            const updatedConversations = [...prev];
            const conv = updatedConversations[convIndex];

            updatedConversations[convIndex] = {
              ...conv,
              last_message: message.content,
              last_message_time: message.timestamp,
              last_message_sender_id: message.sender,
              unread_count: conv.unread_count + 1,
            };

            const [updatedConv] = updatedConversations.splice(convIndex, 1);
            updatedConversations.unshift(updatedConv);

            return updatedConversations;
          } else {
            setTimeout(() => fetchConversations(), 100);
            return prev;
          }
        });
      }
    };

    websocketService.connect();
    websocketService.on("new_message", handleNewMessageInList);

    return () => {
      websocketService.off("new_message", handleNewMessageInList);
    };
  }, [user?.id]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchConversations();
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  // 🔧 UPDATED: Format shared attachments cleanly with "You:" or "{Name}:" prefix
  const formatLastMessagePreview = (item: Conversation) => {
    const message = item.last_message;
    const isMe = item.last_message_sender_id === user?.id;
    const prefix = isMe ? "You: " : `${item.other_user_name}: `;

    if (message.startsWith("SHARE_DESIGN:")) {
      return `${prefix}Sent an attachment`;
    }

    if (
      message.startsWith("PROJECT_CONTEXT:") ||
      message.startsWith("SHARE_PROJECT:")
    ) {
      return `${prefix}Shared a project`;
    }

    // 🔧 NEW: Handle revision requested preview
    if (message.startsWith("REVISION_REQUESTED:")) {
      return `${prefix}Requested a revision`;
    }

    return `${prefix}${message}`;
  };

  const renderConversation = ({ item }: { item: Conversation }) => (
    <TouchableOpacity
      style={styles.conversationItem}
      onPress={() =>
        router.push({
          pathname: "/(designer-tabs)/chat/[userId]",
          params: {
            userId: item.other_user_id.toString(),
            userName: item.other_user_name,
          },
        })
      }
      activeOpacity={0.7}
    >
      <View style={styles.avatarContainer}>
        {item.other_user_profile_picture ? (
          <Image
            source={{ uri: item.other_user_profile_picture }}
            style={styles.avatar}
          />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={24} color="#FFFFFF" />
          </View>
        )}
      </View>

      <View style={styles.conversationContent}>
        <View style={styles.conversationHeader}>
          <Text style={styles.userName} numberOfLines={1}>
            {item.other_user_name}
          </Text>
          <Text style={styles.timestamp}>
            {formatTime(item.last_message_time)}
          </Text>
        </View>

        <View style={styles.messagePreview}>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {formatLastMessagePreview(item)}
          </Text>
          {item.unread_count > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>
                {item.unread_count > 99 ? "99+" : item.unread_count}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <StickyHeader
          firstName={user?.first_name || "User"}
          role="Designer"
          profilePicture={user?.profile_picture}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StickyHeader
        firstName={user?.first_name || "User"}
        role="Designer"
        profilePicture={user?.profile_picture}
      />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
      </View>

      {conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={64} color="#D1D5DB" />
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySubtitle}>
            Start chatting with your clients!
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.other_user_id.toString()}
          renderItem={renderConversation}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  listContent: { paddingVertical: 8 },
  conversationItem: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
  },
  avatarContainer: { marginRight: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
  },
  conversationContent: { flex: 1, justifyContent: "center" },
  conversationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  userName: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    flex: 1,
  },
  timestamp: { fontSize: 12, fontFamily: "Inter-Regular", color: "#6B7280" },
  messagePreview: { flexDirection: "row", alignItems: "center" },
  lastMessage: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: "#22B8B2",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
    marginLeft: 8,
  },
  unreadCount: { fontSize: 11, fontFamily: "Inter-SemiBold", color: "#FFFFFF" },
  separator: { height: 1, backgroundColor: "#F3F4F6", marginLeft: 88 },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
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
  },
});
