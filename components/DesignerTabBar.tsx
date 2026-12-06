import React, { useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import api from "../utils/api";

export default function DesignerTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [unreadCount, setUnreadCount] = useState(0);

  // 🔧 FIX 1: Move hooks ABOVE the early return to satisfy React's Rules of Hooks
  useFocusEffect(
    useCallback(() => {
      const fetchUnreadCount = async () => {
        try {
          const response = await api.get("projects/chat/conversations/");
          const usersWithUnread = response.data.filter(
            (conv: any) => conv.unread_count > 0,
          ).length;
          setUnreadCount(usersWithUnread);
        } catch (error) {
          console.error("Failed to fetch unread messages count:", error);
        }
      };

      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }, []),
  );

  // 🔧 FIX 2: Now we can safely do the early return after all hooks are declared
  const currentRouteName = state.routes[state.index].name;
  if (currentRouteName === "view-ar") {
    return null;
  }

  // Note: "view-ar" is no longer needed in this array since we return null above
  const hiddenRoutePrefixes = [
    "request-detail",
    "notifications",
    "edit-profile",
    "chat/[userId]",
    "design-detail/[id]",
    "purchase-requests",
    "view-ar",
  ];

  const visibleRoutes = state.routes.filter(
    (route) =>
      !hiddenRoutePrefixes.some((prefix) => route.name.startsWith(prefix)),
  );

  const getIcon = (name: string, focused: boolean) => {
    const color = focused ? "#22B8B2" : "#FFFFFF";
    switch (name) {
      case "designs":
        return <Ionicons name="grid" size={26} color={color} />;
      case "projects":
        return <Ionicons name="folder" size={26} color={color} />;
      case "upload-design":
        return <Ionicons name="cloud-upload" size={32} color="#FFFFFF" />;
      case "chats":
        return (
          <View style={styles.iconContainer}>
            <Ionicons name="chatbubble-ellipses" size={26} color={color} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </View>
        );
      case "profile":
        return <Ionicons name="person-circle" size={30} color={color} />;
      default:
        return <Ionicons name="ellipse" size={26} color={color} />;
    }
  };

  return (
    <View
      style={[styles.tabBarContainer, { paddingBottom: insets.bottom + 10 }]}
    >
      <View style={styles.tabBar}>
        {visibleRoutes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label =
            options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : options.title !== undefined
                ? options.title
                : route.name;

          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          const isUploadDesign = route.name === "upload-design";

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              style={[styles.tabItem, isUploadDesign && styles.uploadButton]}
            >
              {isUploadDesign ? (
                <View style={styles.centerButtonCircle}>
                  {getIcon(route.name, false)}
                </View>
              ) : (
                getIcon(route.name, isFocused)
              )}
              <Text
                style={[
                  styles.tabLabel,
                  isFocused && styles.tabLabelFocused,
                  isUploadDesign && styles.uploadLabel,
                ]}
              >
                {String(label)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    backgroundColor: "#1F3A5F",
  },
  tabBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: "#1F3A5F",
    paddingHorizontal: 5,
    paddingTop: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 5,
  },
  uploadButton: {
    marginTop: -60,
  },
  tabLabel: {
    fontSize: 11,
    fontFamily: "Inter-Regular",
    color: "#FFFFFF",
    marginTop: 4,
    textAlign: "center",
  },
  tabLabelFocused: {
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
  },
  uploadLabel: {
    marginTop: 8,
  },
  centerButtonCircle: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: "#22B8B2",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#22B8B2",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 5,
    borderColor: "#F8F9FB",
  },
  iconContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -10,
    backgroundColor: "#EF4444",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "#1F3A5F",
  },
  badgeText: {
    fontSize: 10,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
