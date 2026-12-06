import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AdminTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  const hiddenRoutePrefixes = [
    "models",
    "designers",
    "project-detail/[id]",
    "user-detail/[id]",
    "feedback",
    "notifications",
  ];

  const visibleRoutes = state.routes.filter(
    (route) =>
      !hiddenRoutePrefixes.some((prefix) => route.name.startsWith(prefix)),
  );

  const getIcon = (name: string, focused: boolean) => {
    const color = focused ? "#22B8B2" : "#FFFFFF";
    switch (name) {
      case "index":
        return <Ionicons name="grid" size={26} color={color} />;
      case "users":
        return <Ionicons name="people" size={26} color={color} />;
      case "projects":
        return <Ionicons name="briefcase" size={26} color={color} />;
      case "reports":
        return <Ionicons name="document-text" size={26} color={color} />;
      case "settings":
        return <Ionicons name="settings" size={26} color={color} />;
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
          const isProjects = route.name === "projects"; // 🔧 NEW: Check if this is the projects tab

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

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              style={[styles.tabItem, isProjects && styles.projectsButton]} // 🔧 NEW: Apply elevated style
            >
              {/* 🔧 NEW: Render center circle for projects, normal icon for others */}
              {isProjects ? (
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
                  isProjects && styles.projectsLabel, // 🔧 NEW: Adjust label spacing for elevated button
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
  // 🔧 NEW: Styles for the elevated Projects button
  projectsButton: {
    marginTop: -60,
  },
  projectsLabel: {
    marginTop: 8,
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
  // 🔧 NEW: The circular elevated button style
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
});
