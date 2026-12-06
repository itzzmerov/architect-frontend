import React, { useEffect } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LandingScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: "#1F3A5F" }]}>
      <View style={styles.topSection}>
        <Image
          source={require("../assets/images/house_hero.png")}
          style={styles.heroImage}
          resizeMode="cover"
        />
      </View>

      <ImageBackground
        source={require("../assets/images/background.png")}
        style={styles.bottomCard}
        resizeMode="cover"
      >
        <Image
          source={require("../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>ARchitect</Text>
        <Text style={styles.subtitle}>
          See Your Future Home{"\n"}Before It`s Built.
        </Text>

        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => router.push("/register")}
        >
          <Text style={styles.btnTextPrimary}>Get Started</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => router.push("/login")}
        >
          <Text style={styles.btnTextPrimary}>Login</Text>
        </TouchableOpacity>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FB",
  },
  topSection: {
    flex: 2,
    width: "100%",
    overflow: "hidden",
    marginBottom: -50,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  bottomCard: {
    flex: 2,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    overflow: "hidden",
    paddingHorizontal: 30,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  logo: {
    width: 60,
    height: 60,
    marginBottom: 10,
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
  btnPrimary: {
    backgroundColor: "rgba(31, 58, 95, 0.85)",
    width: "100%",
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: "center",
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  btnTextPrimary: {
    color: "#FFFFFF",
    fontSize: 20,
    fontFamily: "Inter-SemiBold",
  },
});
