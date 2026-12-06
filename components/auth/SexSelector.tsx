import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal } from "react-native";

interface SexSelectorProps {
  selectedSex: string;
  onSelectSex: (sex: string) => void;
}

export default function SexSelector({
  selectedSex,
  onSelectSex,
}: SexSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const sexOptions = [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
  ];

  const getDisplayValue = () => {
    const selected = sexOptions.find((option) => option.value === selectedSex);
    return selected ? selected.label : "Select Sex";
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Sex *</Text>
      <TouchableOpacity style={styles.selector} onPress={() => setIsOpen(true)}>
        <Text style={styles.selectorText}>{getDisplayValue()}</Text>
        <Text style={styles.arrow}>▼</Text>
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Sex</Text>
            {sexOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.option,
                  selectedSex === option.value && styles.optionSelected,
                ]}
                onPress={() => {
                  onSelectSex(option.value);
                  setIsOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    selectedSex === option.value && styles.optionTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", marginBottom: 15 },
  label: {
    position: "absolute",
    top: -10,
    left: 10,
    backgroundColor: "#FFF",
    paddingHorizontal: 5,
    color: "#1F3A5F",
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter-SemiBold",
    zIndex: 1,
  },
  selector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#1F3A5F",
    borderRadius: 8,
    padding: 15,
    backgroundColor: "#FFF",
  },
  selectorText: { fontSize: 14, color: "#111827", fontFamily: "Inter-Regular" },
  arrow: { fontSize: 12, color: "#1F3A5F" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#FFF",
    borderRadius: 15,
    width: "85%",
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 15,
    textAlign: "center",
  },
  option: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  optionSelected: {
    backgroundColor: "#22B8B2",
  },
  optionText: { fontSize: 14, color: "#111827", fontFamily: "Inter-Regular" },
  optionTextSelected: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
