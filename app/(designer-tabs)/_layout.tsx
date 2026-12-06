import React from "react";
import { Tabs } from "expo-router";
import DesignerTabBar from "../../components/DesignerTabBar";

export default function DesignerTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <DesignerTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="designs" options={{ title: "Designs" }} />
      <Tabs.Screen name="projects" options={{ title: "Projects" }} />
      <Tabs.Screen name="upload-design" options={{ title: "Upload Designs" }} />
      <Tabs.Screen name="chats" options={{ title: "Chats" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
