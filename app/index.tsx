import { View, Text, Image, StyleSheet, ImageBackground } from "react-native";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useAuthStore } from "../store/authStore";

export default function LoadingScreen() {
  const router = useRouter();
  const { isAuthenticated, user, loadToken } = useAuthStore();
  const [isAuthChecked, setIsAuthChecked] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      await loadToken();
      setIsAuthChecked(true);
    };
    checkAuth();
  }, []);

  useEffect(() => {
    if (!isAuthChecked) return;

    const timer = setTimeout(() => {
      if (isAuthenticated && user) {
        const role = user.role;
        if (role === "client") router.replace("/(client-tabs)/designs");
        else if (role === "designer")
          router.replace("/(designer-tabs)/designs");
        else if (role === "admin") router.replace("/(admin-tabs)");
        else router.replace("/landing");
      } else {
        router.replace("/landing");
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [isAuthChecked, isAuthenticated, user]);

  return (
    <ImageBackground
      source={require("../assets/images/background.png")}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.contentContainer}>
        <Image
          source={require("../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>ARchitect</Text>
        <Text style={styles.subtitle}>
          See Your Future Home{"\n"}Before It`s Built.
        </Text>
      </View>

      <Text style={styles.copyright}>Copyright © 2026</Text>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  contentContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontFamily: "Montserrat-ExtraBold",
    color: "#FFFFFF",
    marginBottom: 5,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    fontFamily: "Inter-SemiBold",
    color: "#22B8B2",
    textAlign: "center",
    marginBottom: 25,
    lineHeight: 20,
  },
  copyright: {
    color: "#FFFFFF",
    fontSize: 12,
    marginBottom: 40,
    textAlign: "center",
  },
});
