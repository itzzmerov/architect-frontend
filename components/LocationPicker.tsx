import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  ActivityIndicator,
} from "react-native";
// 1. Removed PROVIDER_GOOGLE from the import
import MapView, { Marker } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";

interface LocationPickerProps {
  label: string;
  latitude?: number;
  longitude?: number;
  region?: string;
  province?: string;
  city?: string;
  barangay?: string;
  streetAddress?: string;
  onLocationChange: (latitude: number, longitude: number) => void;
}

export default function LocationPicker({
  label,
  latitude,
  longitude,
  region,
  province,
  city,
  barangay,
  streetAddress,
  onLocationChange,
}: LocationPickerProps) {
  const [showMapModal, setShowMapModal] = useState(false);
  const [tempLat, setTempLat] = useState(latitude || 14.5995);
  const [tempLng, setTempLng] = useState(longitude || 120.9842);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const mapRef = useRef<any>(null); // Changed to any to avoid TS ref issues

  const defaultRegion = {
    latitude: 14.5995,
    longitude: 120.9842,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  const constructSearchQuery = () => {
    const parts = [streetAddress, barangay, city, province, region].filter(
      (part) => part && part.trim() !== "",
    );
    return parts.join(", ");
  };

  const geocodeAddress = async () => {
    const searchQuery = constructSearchQuery();
    if (!searchQuery.trim()) {
      Alert.alert(
        "Notice",
        "Please fill in the address fields first to center the map.",
      );
      return;
    }

    setIsGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery,
        )}&limit=1&countrycodes=ph`,
        {
          headers: {
            "User-Agent": "ArchitectApp/1.0",
          },
        },
      );

      const data = await response.json();

      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        setTempLat(lat);
        setTempLng(lng);

        if (mapRef.current) {
          mapRef.current.animateToRegion(
            {
              latitude: lat,
              longitude: lng,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            },
            1000,
          );
        }
      } else {
        Alert.alert(
          "Location Not Found",
          "Could not find the exact location. You can manually adjust the pin on the map.",
        );
      }
    } catch (error) {
      console.error("Geocoding error:", error);
      Alert.alert(
        "Error",
        "Failed to find location. You can manually adjust the pin on the map.",
      );
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleOpenMap = () => {
    setShowMapModal(true);
    geocodeAddress();
  };

  const handleConfirmLocation = () => {
    onLocationChange(tempLat, tempLng);
    setShowMapModal(false);
  };

  const handleMapPress = (event: any) => {
    const { coordinate } = event.nativeEvent;
    setTempLat(coordinate.latitude);
    setTempLng(coordinate.longitude);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity style={styles.mapButton} onPress={handleOpenMap}>
        <Ionicons name="map" size={20} color="#FFFFFF" />
        <Text style={styles.mapButtonText}>
          {latitude && longitude
            ? "Update Location on Map"
            : "Pick Location on Map"}
        </Text>
      </TouchableOpacity>

      {latitude && longitude && (
        <View style={styles.previewContainer}>
          <MapView
            style={styles.previewMap}
            initialRegion={{
              latitude: latitude,
              longitude: longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
            scrollEnabled={false}
            zoomEnabled={false}
            pointerEvents="none"
          >
            <Marker coordinate={{ latitude: latitude, longitude: longitude }} />
          </MapView>
          <View style={styles.coordinatesContainer}>
            <Ionicons name="location" size={16} color="#22B8B2" />
            <Text style={styles.coordinatesText}>
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </Text>
          </View>
        </View>
      )}

      <Modal
        visible={showMapModal}
        animationType="slide"
        onRequestClose={() => setShowMapModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setShowMapModal(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={28} color="#1F3A5F" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Select Location</Text>
            <View style={{ width: 32 }} />
          </View>

          <View style={styles.mapContainer}>
            <MapView
              ref={mapRef}
              style={styles.map}
              // 2. Removed provider={PROVIDER_GOOGLE}
              initialRegion={defaultRegion}
              onPress={handleMapPress}
              showsUserLocation={true}
              showsMyLocationButton={true}
            >
              <Marker coordinate={{ latitude: tempLat, longitude: tempLng }} />
            </MapView>

            {isGeocoding && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#22B8B2" />
                <Text style={styles.loadingText}>Finding location...</Text>
              </View>
            )}
          </View>

          <View style={styles.modalFooter}>
            <Text style={styles.coordinatesInfo}>
              Lat: {tempLat.toFixed(6)}, Lng: {tempLng.toFixed(6)}
            </Text>
            <TouchableOpacity
              style={styles.confirmButton}
              onPress={handleConfirmLocation}
            >
              <Text style={styles.confirmButtonText}>Confirm Location</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 15 },
  label: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#1F3A5F",
    marginBottom: 8,
    marginTop: 10,
  },
  mapButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#22B8B2",
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  mapButtonText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  previewContainer: {
    marginTop: 10,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  previewMap: {
    width: "100%",
    height: 150,
  },
  coordinatesContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    backgroundColor: "#F8F9FB",
    gap: 6,
  },
  coordinatesText: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
  },
  modalContainer: { flex: 1, backgroundColor: "#FFFFFF" },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  closeButton: { padding: 4 },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  mapContainer: { flex: 1, position: "relative" },
  map: { width: "100%", height: "100%" },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  coordinatesInfo: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 12,
    textAlign: "center",
  },
  confirmButton: {
    backgroundColor: "#22B8B2",
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: "center",
  },
  confirmButtonText: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
