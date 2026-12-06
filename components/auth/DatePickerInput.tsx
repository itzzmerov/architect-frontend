import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";

interface DatePickerInputProps {
  label: string;
  value: string;
  onChange: (dateString: string) => void;
  allowFuture?: boolean;
}

export default function DatePickerInput({
  label,
  value,
  onChange,
  allowFuture = false,
}: DatePickerInputProps) {
  const [show, setShow] = useState(false);

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const parseDate = (dateString: string) => {
    if (!dateString) return new Date();
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const handleChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || parseDate(value);
    setShow(Platform.OS === "ios");

    if (event.type === "set" && selectedDate) {
      onChange(formatDate(selectedDate));
    } else {
      setShow(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={styles.inputContainer}
        onPress={() => setShow(true)}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.text,
            value ? styles.textFilled : styles.textPlaceholder,
          ]}
        >
          {value || "YYYY-MM-DD"}
        </Text>
        <Ionicons
          name="calendar-outline"
          size={24}
          color="#6B7280"
          style={styles.icon}
        />
      </TouchableOpacity>

      {show && (
        <DateTimePicker
          testID="dateTimePicker"
          value={parseDate(value)}
          mode="date"
          display="default"
          {...(!allowFuture && { maximumDate: new Date() })}
          onChange={handleChange}
        />
      )}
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
    padding: 15,
  },
  text: {
    flex: 1,
    fontSize: 16,
  },
  textFilled: {
    color: "#111827",
  },
  textPlaceholder: {
    color: "#A0A0A0",
  },
  icon: {
    marginLeft: 10,
  },
});
