import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import OutlinedInput from "../components/auth/OutlinedInput";
import api from "../utils/api";

export default function ForgotPasswordScreen() {
  const router = useRouter();

  // State for the multi-step flow
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password
  const [isLoading, setIsLoading] = useState(false);

  // Form Data
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // --- MOCK API CALLS (Replace with real API calls later) ---
  const handleSendOtp = async () => {
    if (!email) {
      Alert.alert("Error", "Please enter your email address");
      return;
    }

    setIsLoading(true);
    try {
      await api.post("auth/forgot-password/", { email });
      Alert.alert("Success", "An OTP code has been sent to your email.");
      setStep(2);
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.email?.[0] || "Failed to send OTP.";
      Alert.alert("Error", errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) {
      Alert.alert("Error", "Please enter the OTP code");
      return;
    }

    setIsLoading(true);
    try {
      await api.post("auth/verify-otp/", { email, otp });
      setStep(3);
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.non_field_errors?.[0] || "Invalid OTP.";
      Alert.alert("Error", errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) {
      Alert.alert("Error", "Please fill in both password fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    setIsLoading(true);
    try {
      await api.post("auth/reset-password/", {
        email,
        otp,
        new_password: newPassword,
      });
      Alert.alert("Success", "Your password has been reset successfully!", [
        { text: "OK", onPress: () => router.replace("/login") },
      ]);
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.non_field_errors?.[0] ||
        "Failed to reset password.";
      Alert.alert("Error", errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const getButtonText = () => {
    if (isLoading) return "Processing...";
    if (step === 1) return "Send OTP";
    if (step === 2) return "Submit";
    if (step === 3) return "Reset Password";
    return "Submit";
  };

  const handleMainButtonPress = () => {
    if (step === 1) handleSendOtp();
    else if (step === 2) handleVerifyOtp();
    else if (step === 3) handleResetPassword();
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

        <View style={styles.card}>
          <Text style={styles.title}>
            {step === 1
              ? "Forgot Password"
              : step === 2
                ? "Verify OTP"
                : "Reset Password"}
          </Text>

          {/* STEP 1: Email Input */}
          {step >= 1 && (
            <OutlinedInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              editable={step === 1}
              style={step > 1 ? styles.disabledInput : {}}
            />
          )}

          {/* STEP 2: OTP Input */}
          {step >= 2 && (
            <OutlinedInput
              label="OTP Code"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              placeholder="Enter 6-digit code"
            />
          )}

          {/* STEP 3: New Password Inputs */}
          {step >= 3 && (
            <>
              <OutlinedInput
                label="New Password"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
              />
              <OutlinedInput
                label="Confirm New Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
              />
            </>
          )}

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleMainButtonPress}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.submitText}>{getButtonText()}</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  container: { flex: 1, justifyContent: "flex-end" },
  backBtn: { position: "absolute", top: 50, left: 20, zIndex: 10 },
  backText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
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
    color: "#1F3A5F",
    marginBottom: 30,
  },
  disabledInput: {
    opacity: 0.6,
    backgroundColor: "#F8F9FB",
  },
  submitBtn: {
    backgroundColor: "#1F3A5F",
    width: "100%",
    padding: 16,
    borderRadius: 30,
    alignItems: "center",
    marginTop: 10,
  },
  submitText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
});
