import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface OutlinedInputProps extends TextInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  style?: StyleProp<ViewStyle>; // Explicitly define style prop
}

// 1. Extract 'style' from props so it doesn't get lost in {...props}
export default function OutlinedInput({
  label,
  value,
  onChangeText,
  secureTextEntry,
  style,
  ...props
}: OutlinedInputProps) {
  const [isSecure, setIsSecure] = useState(secureTextEntry || false);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.inputContainer}>
        {/* 2. Safely merge the internal styles with the incoming 'style' prop */}
        <TextInput
          style={[
            styles.input,
            secureTextEntry !== undefined && { paddingRight: 45 },
            style, // This ensures your custom styles (like opacity) are added, not replaced
          ]}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={isSecure}
          placeholderTextColor="#A0A0A0"
          {...props} // 'style' is no longer in here, preventing the override bug
        />

        {secureTextEntry !== undefined && (
          <TouchableOpacity
            style={styles.eyeIcon}
            onPress={() => setIsSecure(!isSecure)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isSecure ? "eye-off-outline" : "eye-outline"}
              size={22}
              color="#6B7280"
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginBottom: 15,
  },
  label: {
    position: "absolute",
    top: -10,
    left: 10,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 5,
    color: "#1F3A5F",
    fontSize: 12,
    fontWeight: "600",
    zIndex: 1,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#1F3A5F",
    borderRadius: 8,
    backgroundColor: "#FFF",
  },
  input: {
    flex: 1,
    padding: 15,
    paddingTop: 12,
    fontSize: 16,
    color: "#111827",
  },
  eyeIcon: {
    position: "absolute",
    right: 15,
    padding: 5,
  },
});
