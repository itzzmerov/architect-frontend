import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Animated,
  Image,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { useAuthStore } from "../store/authStore";
import OutlinedInput from "../components/auth/OutlinedInput";
import StatusModal from "../components/auth/StatusModal";

export default function LoginScreen() {
  const router = useRouter();
  const { login, isLoading } = useAuthStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<
    "pending" | "rejected" | "suspended" | "error"
  >("error");
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalReason, setModalReason] = useState("");
  const [rejectedUserData, setRejectedUserData] = useState<any>(null);

  // Animation value for logo opacity
  const logoOpacity = useState(new Animated.Value(1))[0];

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      "keyboardDidShow",
      () => {
        Animated.timing(logoOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start();
      },
    );

    const keyboardDidHideListener = Keyboard.addListener(
      "keyboardDidHide",
      () => {
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();
      },
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, [logoOpacity]);

  const handleLogin = async () => {
    if (!username || !password) {
      setModalType("error");
      setModalTitle("Missing Information");
      setModalMessage("Please fill in both username and password fields.");
      setModalReason("");
      setShowModal(true);
      return;
    }

    const result = await login(username, password);

    if (result.success) {
      const role = useAuthStore.getState().user?.role;

      // 🔧 FIX: Explicitly navigate to the 'designs' screen since 'index.tsx' was removed
      if (role === "client") {
        router.replace("/(client-tabs)/designs");
      } else if (role === "designer") {
        router.replace("/(designer-tabs)/designs");
      } else if (role === "admin") {
        router.replace("/(admin-tabs)");
      } else {
        router.replace("/landing");
      }
    } else {
      const errorData = result.errors;

      if (errorData?.error === "pending_verification") {
        setModalType("pending");
        setModalTitle("Account Pending Verification");
        setModalMessage(
          errorData.message ||
            "Your account is pending verification. Please wait for admin approval.",
        );
        setModalReason("");
      } else if (errorData?.error === "rejected") {
        setModalType("rejected");
        setModalTitle("Registration Rejected");
        setModalMessage(
          errorData.message || "Your registration was rejected by the admin.",
        );
        setModalReason(errorData.rejection_reason || "No reason provided");
        setRejectedUserData(errorData.user_data);
      } else if (errorData?.error === "suspended") {
        setModalType("suspended");
        setModalTitle("Account Suspended");
        setModalMessage(
          errorData.message || "Your account has been suspended.",
        );
        setModalReason(
          errorData.suspension_reason || "Violation of terms and conditions",
        );
      } else if (errorData?.error === "invalid_credentials") {
        setModalType("error");
        setModalTitle("Login Failed");
        setModalMessage(errorData.message || "Invalid username or password.");
        setModalReason("");
      } else {
        setModalType("error");
        setModalTitle("Login Error");
        setModalMessage(
          errorData?.message || "An error occurred. Please try again.",
        );
        setModalReason("");
      }

      setShowModal(true);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setRejectedUserData(null);
  };

  const handleReRegister = () => {
    setShowModal(false);
    router.push({
      pathname: "/register",
      params: {
        reRegister: "true",
        userData: JSON.stringify(rejectedUserData),
      },
    });
  };

  return (
    <ImageBackground
      source={require("../assets/images/background.png")}
      style={[styles.bg, { backgroundColor: "#1F3A5F" }]}
      resizeMode="cover"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>

        <Animated.View style={[styles.logoContainer, { opacity: logoOpacity }]}>
          <Image
            source={require("../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.logoTitle}>ARchitect</Text>
          <Text style={styles.subtitle}>
            See Your Future Home{"\n"}Before It`s Built.
          </Text>
        </Animated.View>

        <View style={styles.card}>
          <Text style={styles.title}>Login</Text>

          <OutlinedInput
            label="Username"
            value={username}
            onChangeText={setUsername}
          />
          <OutlinedInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <View style={styles.row}>
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={() => setRememberMe(!rememberMe)}
            >
              <View
                style={[styles.checkbox, rememberMe && styles.checkboxChecked]}
              />
              <Text style={styles.checkboxLabel}>Remember Me</Text>
            </TouchableOpacity>

            <Link href="/forgot-password" asChild>
              <TouchableOpacity>
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>
            </Link>
          </View>

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleLogin}
            disabled={isLoading}
          >
            <Text style={styles.submitText}>
              {isLoading ? "Logging in..." : "Login"}
            </Text>
          </TouchableOpacity>
        </View>

        <StatusModal
          visible={showModal}
          type={modalType}
          title={modalTitle}
          message={modalMessage}
          reason={modalReason}
          onClose={handleCloseModal}
          onReRegister={modalType === "rejected" ? handleReRegister : undefined}
        />
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: "#1F3A5F" },
  container: { flex: 1, justifyContent: "flex-end" },
  backBtn: { position: "absolute", top: 60, left: 20, zIndex: 10 },
  backText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  logoContainer: { alignItems: "center", marginBottom: 20 },
  logo: { width: 60, height: 60, marginBottom: 10 },
  logoTitle: {
    fontSize: 28,
    fontFamily: "Montserrat-ExtraBold",
    color: "#FFFFFF",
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
  card: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 30,
    paddingBottom: 50,
    width: "100%",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1A2B4C",
    marginBottom: 30,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
  },
  checkboxContainer: { flexDirection: "row", alignItems: "center" },
  checkbox: {
    width: 16,
    height: 16,
    borderWidth: 2,
    borderColor: "#1F3A5F",
    marginRight: 8,
    borderRadius: 4,
  },
  checkboxChecked: { backgroundColor: "#22B8B2", borderColor: "#22B8B2" },
  checkboxLabel: {
    color: "#1F3A5F",
    fontSize: 14,
    fontFamily: "Inter-Regular",
  },
  forgotText: {
    color: "#22B8B2",
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter-SemiBold",
  },
  submitBtn: {
    backgroundColor: "#1F3A5F",
    width: "100%",
    padding: 16,
    borderRadius: 30,
    alignItems: "center",
    marginTop: 10,
  },
  submitText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    fontFamily: "Inter-SemiBold",
  },
});
