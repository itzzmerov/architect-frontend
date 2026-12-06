import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface RoleSelectorProps {
  selectedRole: string;
  onSelectRole: (role: string) => void;
}

export default function RoleSelector({ selectedRole, onSelectRole }: RoleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const roles = ['Client', 'Designer'];

  return (
    <View style={styles.container}>
      <Text style={styles.label}>User Role</Text>
      <TouchableOpacity 
        style={styles.selector} 
        onPress={() => setIsOpen(!isOpen)}
      >
        <Text style={styles.selectorText}>{selectedRole || 'Select Role'}</Text>
        <Text style={styles.arrow}>▼</Text>
      </TouchableOpacity>
      
      {isOpen && (
        <View style={styles.dropdown}>
          {roles.map((role) => (
            <TouchableOpacity 
              key={role} 
              style={styles.option}
              onPress={() => {
                onSelectRole(role.toLowerCase());
                setIsOpen(false);
              }}
            >
              <Text style={styles.optionText}>{role}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', marginBottom: 15, zIndex: 10 },
  label: {
    position: 'absolute', top: -10, left: 10, backgroundColor: '#FFF',
    paddingHorizontal: 5, color: '#1A2B4C', fontSize: 12, fontWeight: '600', zIndex: 1,
  },
  selector: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderWidth: 1, borderColor: '#1A2B4C', borderRadius: 8, padding: 15, backgroundColor: '#FFF',
  },
  selectorText: { fontSize: 16, color: '#000' },
  arrow: { fontSize: 12, color: '#1A2B4C' },
  dropdown: {
    position: 'absolute', top: 45, width: '100%', backgroundColor: '#FFF',
    borderWidth: 1, borderColor: '#1A2B4C', borderRadius: 8, overflow: 'hidden', zIndex: 20,
  },
  option: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  optionText: { fontSize: 16, color: '#000' },
});