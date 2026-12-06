import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../../../utils/api";
import websocketService from "../../../utils/websocket";
import { useAuthStore } from "../../../store/authStore";
import { formatBudget } from "../../../utils/formatters";

interface Message {
  id: number;
  sender: number;
  receiver: number;
  content: string;
  timestamp: string;
  sender_name: string;
  receiver_name: string;
  sender_profile_picture: string | null;
  receiver_profile_picture: string | null;
  is_read?: boolean;
}

export default function DesignerChatScreen() {
  const router = useRouter();
  const {
    userId,
    userName,
    projectTitle,
    houseType,
    floorArea,
    locationAddress,
  } = useLocalSearchParams();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // 🔧 FIX 1: Declare ALL functions BEFORE the hooks that call them

  const handleIncomingMessage = useCallback(
    (payload: any) => {
      const message = payload.message || payload.data || payload;
      if (message && String(message.sender) === String(userId)) {
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === message.id);
          if (exists) return prev;
          return [...prev, message];
        });
      }
    },
    [userId],
  );

  const handleSentMessage = useCallback(
    (payload: any) => {
      const message = payload.message || payload.data || payload;
      if (
        message &&
        String(message.sender) === String(user?.id) &&
        String(message.receiver) === String(userId)
      ) {
        setMessages((prev) => {
          const optimisticIndex = prev.findIndex(
            (m) =>
              m.id > 1000000000000 &&
              m.content === message.content &&
              String(m.sender) === String(user?.id),
          );
          if (optimisticIndex !== -1) {
            const updated = [...prev];
            updated[optimisticIndex] = message;
            return updated;
          }
          const exists = prev.some((m) => m.id === message.id);
          if (exists) return prev;
          return [...prev, message];
        });
      }
    },
    [user?.id, userId],
  );

  const sendProjectContext = useCallback(
    async (currentMessages: Message[]) => {
      if (!projectTitle) return;

      const contextPayload = {
        title: projectTitle,
        type: houseType,
        area: floorArea,
        location: locationAddress,
      };
      const messageContent = `PROJECT_CONTEXT:${JSON.stringify(contextPayload)}`;

      const optimisticMessage: Message = {
        id: Date.now(),
        sender: parseInt(user?.id.toString() || "0"),
        receiver: parseInt(userId as string),
        content: messageContent,
        timestamp: new Date().toISOString(),
        sender_name: `${user?.first_name} ${user?.last_name}`,
        receiver_name: userName as string,
        sender_profile_picture: user?.profile_picture || null,
        receiver_profile_picture: null,
        is_read: false,
      };

      setMessages((prev) => [...prev, optimisticMessage]);

      try {
        const sent = websocketService.sendMessage(
          parseInt(userId as string),
          messageContent,
        );
        if (!sent) {
          await api.post("projects/chat/send/", {
            receiver_id: parseInt(userId as string),
            content: messageContent,
          });
        }
      } catch (error) {
        console.error("Failed to send project context:", error);
        setMessages((prev) =>
          prev.filter((m) => m.id !== optimisticMessage.id),
        );
      }
    },
    [
      projectTitle,
      houseType,
      floorArea,
      locationAddress,
      user?.id,
      user?.first_name,
      user?.last_name,
      user?.profile_picture,
      userId,
      userName,
    ],
  );

  const fetchMessages = useCallback(async () => {
    try {
      const response = await api.get(`projects/chat/messages/${userId}/`);
      const fetchedMessages = response.data;
      setMessages(fetchedMessages);

      if (projectTitle) {
        const alreadyExists = fetchedMessages.some((m: Message) => {
          if (m.content.startsWith("PROJECT_CONTEXT:")) {
            try {
              const payload = JSON.parse(
                m.content.replace("PROJECT_CONTEXT:", ""),
              );
              return payload.title === projectTitle;
            } catch (e) {
              return false;
            }
          }
          return false;
        });
        if (!alreadyExists) {
          await sendProjectContext(fetchedMessages);
        }
      }
    } catch (error: any) {
      if (error.response?.status !== 401) {
        console.error("Error fetching messages:", error);
      }
    } finally {
      setLoading(false);
    }
  }, [userId, projectTitle, sendProjectContext]);

  const handleSendMessage = useCallback(async () => {
    if (!newMessage.trim()) return;
    const messageContent = newMessage.trim();
    setNewMessage("");
    setSending(true);

    const optimisticMessage: Message = {
      id: Date.now(),
      sender: parseInt(user?.id.toString() || "0"),
      receiver: parseInt(userId as string),
      content: messageContent,
      timestamp: new Date().toISOString(),
      sender_name: `${user?.first_name} ${user?.last_name}`,
      receiver_name: userName as string,
      sender_profile_picture: user?.profile_picture || null,
      receiver_profile_picture: null,
      is_read: false,
    };

    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      const sent = websocketService.sendMessage(
        parseInt(userId as string),
        messageContent,
      );
      if (!sent) {
        const response = await api.post("projects/chat/send/", {
          receiver_id: parseInt(userId as string),
          content: messageContent,
        });
        setMessages((prev) =>
          prev.map((m) => (m.id === optimisticMessage.id ? response.data : m)),
        );
      }
    } catch (error: any) {
      if (error.response?.status === 401) {
        Alert.alert("Session Expired", "Please login again.");
        router.back();
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== optimisticMessage.id));
      setNewMessage(messageContent);
      Alert.alert("Error", "Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  }, [
    newMessage,
    user?.id,
    userId,
    user?.first_name,
    user?.last_name,
    user?.profile_picture,
    userName,
    router,
  ]);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isSent = String(item.sender) === String(user?.id);

    // 🔧 NEW: Handle REVISION_REQUESTED messages
    if (item.content.startsWith("REVISION_REQUESTED:")) {
      try {
        const data = JSON.parse(
          item.content.replace("REVISION_REQUESTED:", ""),
        );
        return (
          <View
            style={[
              styles.messageContainer,
              isSent ? styles.sentContainer : styles.receivedContainer,
            ]}
          >
            <View style={styles.linkPreviewCard}>
              {data.cover_image ? (
                <Image
                  source={{ uri: data.cover_image }}
                  style={styles.linkPreviewImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.linkPreviewImagePlaceholder}>
                  <Ionicons
                    name="construct-outline"
                    size={24}
                    color="#9CA3AF"
                  />
                </View>
              )}
              <View style={styles.linkPreviewContent}>
                <View style={styles.linkPreviewHeader}>
                  <Ionicons name="refresh" size={14} color="#D97706" />
                  <Text style={[styles.linkPreviewTitle, { color: "#D97706" }]}>
                    Revision Requested
                  </Text>
                </View>
                <Text style={styles.linkPreviewName}>{data.title}</Text>
                <View style={styles.linkPreviewRow}>
                  <Ionicons name="home-outline" size={14} color="#6B7280" />
                  <Text style={styles.linkPreviewText}>
                    {data.house_type} • {data.floor_area}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.linkPreviewText,
                    { marginTop: 8, fontStyle: "italic", color: "#D97706" },
                  ]}
                >
                  Please review the requested changes.
                </Text>
              </View>
            </View>
          </View>
        );
      } catch (e) {
        console.error("Failed to parse revision request", e);
      }
    }

    // 🔧 UPDATED: Handle SHARE_DESIGN messages (made dynamic for isSent)
    if (item.content.startsWith("SHARE_DESIGN:")) {
      try {
        const data = JSON.parse(item.content.replace("SHARE_DESIGN:", ""));
        return (
          <View
            style={[
              styles.messageContainer,
              isSent ? styles.sentContainer : styles.receivedContainer,
            ]}
          >
            {!isSent && (
              <View style={styles.messageAvatar}>
                {item.sender_profile_picture ? (
                  <Image
                    source={{ uri: item.sender_profile_picture }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons name="person" size={16} color="#FFFFFF" />
                  </View>
                )}
              </View>
            )}
            <View style={styles.linkPreviewCard}>
              {data.cover_image ? (
                <Image
                  source={{ uri: data.cover_image }}
                  style={styles.linkPreviewImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.linkPreviewImagePlaceholder}>
                  <Ionicons name="image-outline" size={24} color="#9CA3AF" />
                </View>
              )}
              <View style={styles.linkPreviewContent}>
                <View style={styles.linkPreviewHeader}>
                  <Ionicons name="color-palette" size={14} color="#22B8B2" />
                  <Text style={styles.linkPreviewTitle}>
                    Shared Pre-made Design
                  </Text>
                </View>
                <Text style={styles.linkPreviewName}>{data.title}</Text>
              </View>
            </View>
          </View>
        );
      } catch (e) {
        console.error("Failed to parse shared design", e);
      }
    }

    // 🔧 UPDATED: Handle SHARE_PROJECT messages (made dynamic for isSent)
    if (item.content.startsWith("SHARE_PROJECT:")) {
      try {
        const data = JSON.parse(item.content.replace("SHARE_PROJECT:", ""));
        return (
          <View
            style={[
              styles.messageContainer,
              isSent ? styles.sentContainer : styles.receivedContainer,
            ]}
          >
            {!isSent && (
              <View style={styles.messageAvatar}>
                {item.sender_profile_picture ? (
                  <Image
                    source={{ uri: item.sender_profile_picture }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons name="person" size={16} color="#FFFFFF" />
                  </View>
                )}
              </View>
            )}
            <View style={styles.linkPreviewCard}>
              {data.cover_image ? (
                <Image
                  source={{ uri: data.cover_image }}
                  style={styles.linkPreviewImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.linkPreviewImagePlaceholder}>
                  <Ionicons name="home-outline" size={24} color="#9CA3AF" />
                </View>
              )}
              <View style={styles.linkPreviewContent}>
                <View style={styles.linkPreviewHeader}>
                  <Ionicons name="briefcase" size={14} color="#22B8B2" />
                  <Text style={styles.linkPreviewTitle}>
                    Shared Project Request
                  </Text>
                </View>
                <Text style={styles.linkPreviewName}>{data.title}</Text>
                <View style={styles.linkPreviewRow}>
                  <Ionicons name="home-outline" size={14} color="#6B7280" />
                  <Text style={styles.linkPreviewText}>
                    {data.house_type} • {data.floor_area} sqm
                  </Text>
                </View>
                <View style={styles.linkPreviewRow}>
                  <Ionicons name="location-outline" size={14} color="#6B7280" />
                  <Text style={styles.linkPreviewText} numberOfLines={1}>
                    {data.location_address}
                  </Text>
                </View>
                {data.budget_min && data.budget_max && (
                  <View style={styles.linkPreviewRow}>
                    <Ionicons name="cash-outline" size={14} color="#6B7280" />
                    <Text style={styles.linkPreviewText}>
                      ₱{formatBudget(data.budget_min)} - ₱
                      {formatBudget(data.budget_max)}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        );
      } catch (e) {
        console.error("Failed to parse shared project", e);
      }
    }

    // 🔧 UPDATED: Handle PROJECT_CONTEXT messages (made dynamic for isSent)
    if (item.content.startsWith("PROJECT_CONTEXT:")) {
      try {
        const data = JSON.parse(item.content.replace("PROJECT_CONTEXT:", ""));
        return (
          <View
            style={[
              styles.messageContainer,
              isSent ? styles.sentContainer : styles.receivedContainer,
            ]}
          >
            {!isSent && (
              <View style={styles.messageAvatar}>
                {item.sender_profile_picture ? (
                  <Image
                    source={{ uri: item.sender_profile_picture }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons name="person" size={16} color="#FFFFFF" />
                  </View>
                )}
              </View>
            )}
            <View style={styles.linkPreviewCard}>
              <View style={styles.linkPreviewAccent} />
              <View style={styles.linkPreviewContent}>
                <View style={styles.linkPreviewHeader}>
                  <Ionicons name="briefcase" size={16} color="#22B8B2" />
                  <Text style={styles.linkPreviewTitle}>Project Details</Text>
                </View>
                <Text style={styles.linkPreviewName}>{data.title}</Text>
                <View style={styles.linkPreviewRow}>
                  <Ionicons name="home-outline" size={14} color="#6B7280" />
                  <Text style={styles.linkPreviewText}>
                    {data.type} • {data.area} sqm
                  </Text>
                </View>
                <View style={styles.linkPreviewRow}>
                  <Ionicons name="location-outline" size={14} color="#6B7280" />
                  <Text style={styles.linkPreviewText} numberOfLines={1}>
                    {data.location}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        );
      } catch (e) {
        console.error("Failed to parse project context", e);
      }
    }

    // Default text message rendering
    return (
      <View
        style={[
          styles.messageContainer,
          isSent ? styles.sentContainer : styles.receivedContainer,
        ]}
      >
        {!isSent && (
          <View style={styles.messageAvatar}>
            {item.sender_profile_picture ? (
              <Image
                source={{ uri: item.sender_profile_picture }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={16} color="#FFFFFF" />
              </View>
            )}
          </View>
        )}
        <View
          style={[
            styles.messageBubble,
            isSent ? styles.sentBubble : styles.receivedBubble,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isSent ? styles.sentText : styles.receivedText,
            ]}
          >
            {item.content}
          </Text>
          <Text
            style={[
              styles.messageTime,
              isSent ? styles.sentTime : styles.receivedTime,
            ]}
          >
            {formatTime(item.timestamp)}
          </Text>
        </View>
      </View>
    );
  };

  // 🔧 FIX 2: Hooks now come AFTER the functions they call

  useFocusEffect(
    useCallback(() => {
      if (user?.id && userId) {
        fetchMessages();
      }
    }, [user?.id, userId, fetchMessages]),
  );

  useEffect(() => {
    if (!user || !user.id) {
      // 🔧 FIX 3: Defer setState to avoid the cascading render warning
      setTimeout(() => setLoading(false), 0);
      return;
    }
    if (userId && user.id.toString() === userId.toString()) {
      Alert.alert("Error", "Invalid chat conversation.");
      router.back();
      return;
    }

    websocketService.connect();
    websocketService.on("new_message", handleIncomingMessage);
    websocketService.on("message_sent", handleSentMessage);

    return () => {
      websocketService.off("new_message", handleIncomingMessage);
      websocketService.off("message_sent", handleSentMessage);
    };
  }, [
    userId,
    user?.id,
    fetchMessages,
    handleIncomingMessage,
    handleSentMessage,
    router,
  ]);

  useEffect(() => {
    if (!loading && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 150);
    }
  }, [loading, messages]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(designer-tabs)/chats")}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#1F3A5F" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{userName}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => {
            flatListRef.current?.scrollToEnd({ animated: true });
          }}
        />
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={newMessage}
            onChangeText={setNewMessage}
            placeholder="Type a message..."
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={1000}
            returnKeyType="send"
            onSubmitEditing={handleSendMessage}
            blurOnSubmit={false}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!newMessage.trim() || sending) && styles.sendButtonDisabled,
            ]}
            onPress={handleSendMessage}
            disabled={!newMessage.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send" size={20} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backBtn: { padding: 4 },
  headerInfo: { flex: 1, alignItems: "center" },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  keyboardAvoidingView: { flex: 1 },
  messagesList: { padding: 20, paddingBottom: 10 },
  messageContainer: {
    flexDirection: "row",
    marginBottom: 16,
    alignItems: "flex-end",
  },
  receivedContainer: { justifyContent: "flex-start" },
  sentContainer: { justifyContent: "flex-end" },
  messageAvatar: { marginRight: 8 },
  avatar: { width: 32, height: 32, borderRadius: 16 },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
  },
  messageBubble: {
    maxWidth: "75%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  receivedBubble: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 16,
  },
  sentBubble: {
    backgroundColor: "#22B8B2",
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: 15,
    fontFamily: "Inter-Regular",
    color: "#111827",
    lineHeight: 20,
  },
  receivedText: { color: "#111827" },
  sentText: { color: "#FFFFFF" },
  messageTime: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#9CA3AF",
    marginTop: 4,
    alignSelf: "flex-end",
  },
  receivedTime: { color: "#9CA3AF" },
  sentTime: { color: "rgba(255, 255, 255, 0.8)" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    paddingBottom: 12,
  },
  input: {
    flex: 1,
    backgroundColor: "#F8F9FB",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: "Inter-Regular",
    color: "#111827",
    maxHeight: 100,
    marginRight: 8,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 2,
  },
  sendButtonDisabled: { backgroundColor: "#D1D5DB" },
  linkPreviewCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    maxWidth: "85%",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  linkPreviewImage: { width: "100%", height: 140, backgroundColor: "#F3F4F6" },
  linkPreviewImagePlaceholder: {
    width: "100%",
    height: 140,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  linkPreviewAccent: { width: 4, backgroundColor: "#22B8B2" },
  linkPreviewContent: { flex: 1, padding: 12 },
  linkPreviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  linkPreviewTitle: {
    fontSize: 11,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  linkPreviewName: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 8,
  },
  linkPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  linkPreviewText: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#4B5563",
    flex: 1,
  },
});
