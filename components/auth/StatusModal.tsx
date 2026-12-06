import React from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface StatusModalProps {
  visible: boolean;
  type: "pending" | "rejected" | "suspended" | "error";
  title: string;
  message: string;
  reason?: string;
  onClose: () => void;
  onReRegister?: () => void;
}

export default function StatusModal({
  visible,
  type,
  title,
  message,
  reason,
  onClose,
  onReRegister,
}: StatusModalProps) {
  const getIcon = () => {
    switch (type) {
      case "pending":
        return { name: "hourglass-outline", color: "#F59E0B" };
      case "rejected":
        return { name: "close-circle-outline", color: "#EF4444" };
      case "suspended":
        return { name: "ban-outline", color: "#DC2626" };
      case "error":
        return { name: "alert-circle-outline", color: "#EF4444" };
      default:
        return { name: "information-circle-outline", color: "#6B7280" };
    }
  };

  const icon = getIcon();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: `${icon.color}20` },
            ]}
          >
            <Ionicons name={icon.name as any} size={48} color={icon.color} />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {reason && (
            <View style={styles.reasonContainer}>
              <Text style={styles.reasonLabel}>Reason:</Text>
              <ScrollView style={styles.reasonScroll} nestedScrollEnabled>
                <Text style={styles.reasonText}>{reason}</Text>
              </ScrollView>
            </View>
          )}

          <View style={styles.buttonContainer}>
            {type === "rejected" && onReRegister && (
              <TouchableOpacity
                style={styles.reRegisterBtn}
                onPress={onReRegister}
              >
                <Text style={styles.reRegisterText}>Re-Register</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.closeBtn,
                type === "rejected" && onReRegister && styles.closeBtnSecondary,
              ]}
              onPress={onClose}
            >
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 30,
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 12,
    textAlign: "center",
  },
  message: {
    fontSize: 15,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20,
  },
  reasonContainer: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  reasonLabel: {
    fontSize: 13,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
  },
  reasonScroll: {
    maxHeight: 100,
  },
  reasonText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#374151",
    lineHeight: 20,
  },
  buttonContainer: {
    width: "100%",
    gap: 10,
  },
  reRegisterBtn: {
    backgroundColor: "#22B8B2",
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: "center",
  },
  reRegisterText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  closeBtn: {
    backgroundColor: "#1F3A5F",
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: "center",
  },
  closeBtnSecondary: {
    backgroundColor: "#F3F4F6",
  },
  closeText: {
    fontSize: 15,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
