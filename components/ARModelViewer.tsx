import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import {
  ViroARScene,
  ViroARSceneNavigator,
  Viro3DObject,
  ViroNode,
  ViroAmbientLight,
  ViroDirectionalLight,
} from "@reactvision/react-viro";

import {
  useARStore,
  type ARObject,
  type CameraTransform,
} from "../store/arStore";

const DEFAULT_MODEL_URI =
  "https://res.cloudinary.com/xq294caf/image/upload/v1794923658/house_interrior.glb";

const DEFAULT_IMAGE_URI =
  "https://res.cloudinary.com/xq294caf/image/upload/v1796453228/logo-solid.png";

const objectModels = [
  {
    key: "speaker",
    label: "Speaker",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274293/Speaker.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564555/speaker-bg.jpg",
  },
  {
    key: "wooden_cabinet",
    label: "Wooden Cabinet",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274292/cabinet.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564555/cabinet-bg.jpg",
  },
  {
    key: "lamp",
    label: "Lamp",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274291/Lamp.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564555/lamp-bg.jpg",
  },
  {
    key: "bed",
    label: "Bed",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274290/bed.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564554/bed-bg.jpg",
  },
  {
    key: "stove",
    label: "Stove",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274289/Stovetop.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564558/stovetop-bg.jpg",
  },
  {
    key: "aircon",
    label: "Aircon",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274288/Aircon.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564554/aircon-bg.jpg",
  },
  {
    key: "water_dispenser",
    label: "Water Dispenser",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274288/Water_Dispenser.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564557/water-dispenser-bg.jpg",
  },
  {
    key: "mirror",
    label: "Mirror",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274287/mirror.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564559/mirror-bg.jpg",
  },
  {
    key: "oven",
    label: "Oven",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274286/oven.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564555/oven-bg.jpg",
  },
  {
    key: "desk",
    label: "Desk",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274285/desk.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564559/desk-bg.jpg",
  },
  {
    key: "wooden_chair",
    label: "Wooden Chair",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274285/chair.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564554/chair-bg.jpg",
  },
  {
    key: "wooden_fence",
    label: "Wooden Fence",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274284/Wooden_Fence.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564555/fence-bg.jpg",
  },
  {
    key: "table_set",
    label: "Table Set",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274283/table.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564556/table-bg.jpg",
  },
  {
    key: "white_sofa",
    label: "White Sofa",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274282/Sofa_White.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564555/sofa-bg.jpg",
  },
  {
    key: "television",
    label: "Television",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274281/TV.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564554/tv-bg.jpg",
  },
  {
    key: "refrigerator",
    label: "Refrigerator",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274281/Refrigrator.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564554/refigerator-bg.jpg",
  },
  {
    key: "garden",
    label: "Garden",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274247/garden.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564560/vegetable-garden-bg.webp",
  },
  {
    key: "car",
    label: "Car",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274246/CarNi.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564561/orange-car-bg.webp",
  },
  {
    key: "washing_machine",
    label: "Washing Machine",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274244/washing-machine.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564554/washing-machine-bg.jpg",
  },
  {
    key: "venetian_blind",
    label: "Blind Curtain",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274242/venetian-blind.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564558/blind-curtain-bg.webp",
  },
  {
    key: "vase",
    label: "Vase",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274241/vase.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564563/vase-bg.webp",
  },
  {
    key: "red_sofa",
    label: "Red Sofa",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274237/sofa_1.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564563/couch-sofa-bg.webp",
  },
  {
    key: "rug",
    label: "Rug",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274236/Rug.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564564/rug-bg.webp",
  },
  {
    key: "room_door_mat",
    label: "Room Door Mat",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274235/room-doormat-kit.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564560/room-doormat-bg.webp",
  },
  {
    key: "pleated_curtain_panels",
    label: "Pleated Curtain Panels",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274234/pleated-curtain-panels.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564558/curtain-bg.webp",
  },
  {
    key: "plant",
    label: "Plant",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274232/plant.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564562/plant-bg.webp",
  },
  {
    key: "sculpture",
    label: "Sculpture",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274230/marble-wave-sculpture.glb",
    image: DEFAULT_IMAGE_URI,
  },
  {
    key: "freestanding_hat_stand",
    label: "Freestanding Hat Stand",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274226/freestanding-hat-stand.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564562/hatstand-bg.png",
  },
  {
    key: "mini_flower_bed",
    label: "Mini Flower Bed",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274225/flower.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564561/flower-bg.webp",
  },
  {
    key: "single_door_mat",
    label: "Single Door Mat",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274224/doormat.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564561/doormat-bg.png",
  },
  {
    key: "alarm_clock",
    label: "Alarm Clock",
    uri: "https://res.cloudinary.com/xq294caf/image/upload/v1796274220/clock.glb",
    image:
      "https://res.cloudinary.com/xq294caf/image/upload/v1796564555/clock-bg.jpg",
  },
];

interface ARModelViewerProps {
  modelUrl?: string;
  projectTitle?: string;
  onClose?: () => void;
}

export default function ARModelViewer({
  modelUrl,
  projectTitle,
  onClose,
}: ARModelViewerProps) {
  const router = useRouter();
  const navigation = useNavigation();
  const arSceneRef = useRef<any>(null);

  const [arInitialized, setArInitialized] = useState(false);
  const [arMode, setArMode] = useState<"editing" | "placed" | "object_editing">(
    "editing",
  );

  const [showObjectSelector, setShowObjectSelector] = useState<boolean>(false);
  const [showDistanceSlider, setShowDistanceSlider] = useState<boolean>(false);
  const [showRotateSlider, setShowRotateSlider] = useState<boolean>(false);
  const [showMoveYSlider, setShowMoveYSlider] = useState<boolean>(false);
  const [showMoveXSlider, setShowMoveXSlider] = useState<boolean>(false);

  const [placedTransform, setPlacedTransform] = useState<{
    y: number;
    z: number;
    scale: number;
    rotation: number;
  } | null>(null);

  const [initialObjectPos, setInitialObjectPos] = useState<
    [number, number, number] | null
  >(null);

  const objectIdCounter = useRef(0);

  const activeObject = useARStore((state) => state.activeObject);
  const setActiveObject = useARStore((state) => state.setActiveObject);
  const addPlacedObject = useARStore((state) => state.addPlacedObject);
  const cameraTransform = useARStore((state) => state.cameraTransform);

  const modelScale = useARStore((state) => state.modelScale);
  const setModelScale = useARStore((state) => state.setModelScale);
  const modelRotation = useARStore((state) => state.modelRotation);
  const setModelRotation = useARStore((state) => state.setModelRotation);
  const yPosition = useARStore((state) => state.yPosition);
  const setYPosition = useARStore((state) => state.setYPosition);
  const zPosition = useARStore((state) => state.zPosition);
  const setZPosition = useARStore((state) => state.setZPosition);
  const resetAR = useARStore((state) => state.resetAR);

  useEffect(() => {
    navigation.setOptions({ tabBarStyle: { display: "none" } });
    return () => {
      navigation.setOptions({ tabBarStyle: undefined });
    };
  }, [navigation]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setArInitialized(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        resetAR();
        setArMode("editing");
        setPlacedTransform(null);
        setInitialObjectPos(null);
        setShowObjectSelector(false);
        setShowDistanceSlider(false);
        setShowRotateSlider(false);
        setShowMoveYSlider(false);
        setShowMoveXSlider(false);
      };
    }, [resetAR]),
  );

  const handleExit = () => {
    if (onClose) {
      onClose();
    } else {
      router.back();
    }
  };

  const handlePlaceModel = () => {
    setPlacedTransform({
      y: yPosition,
      z: zPosition,
      scale: modelScale,
      rotation: modelRotation,
    });
    setArMode("placed");
    setShowDistanceSlider(false);
    setShowRotateSlider(false);
    setShowMoveYSlider(false);
    setShowMoveXSlider(false);
  };

  const handleSelectAndPlaceObject = (modelKey: string) => {
    const selectedModel = objectModels.find((m) => m.key === modelKey);
    if (!selectedModel) return;

    setShowObjectSelector(false);
    let spawnPos: [number, number, number] = [0, -1.0, -2];
    let spawnRot = 0;

    if (cameraTransform) {
      const [cx, cy, cz] = cameraTransform.position;
      const ry = cameraTransform.rotation[1];
      const rad = (ry * Math.PI) / 180;
      const distance = 1.5;

      const spawnX = cx - distance * Math.sin(rad);
      const spawnZ = cz - distance * Math.cos(rad);
      const spawnY = cy - 1.0;
      spawnPos = [spawnX, spawnY, spawnZ];

      const dx = cx - spawnX;
      const dz = cz - spawnZ;
      spawnRot = Math.atan2(dx, dz) * (180 / Math.PI);
    }

    setInitialObjectPos(spawnPos);

    objectIdCounter.current += 1;
    const newId = `obj_${objectIdCounter.current}`;

    setActiveObject({
      id: newId,
      modelUri: selectedModel.uri,
      position: spawnPos,
      scale: 1.0,
      rotation: spawnRot,
    });
    setArMode("object_editing");
  };

  const handleConfirmObject = () => {
    const currentObj = useARStore.getState().activeObject;
    if (currentObj) {
      addPlacedObject(currentObj);
      setActiveObject(null);
      setInitialObjectPos(null);
      setArMode("placed");
    }
  };

  const handleCancelObject = () => {
    setActiveObject(null);
    setInitialObjectPos(null);
    setArMode("placed");
  };

  const handleResetPlacement = () => {
    setArMode("editing");
    setPlacedTransform(null);
    setInitialObjectPos(null);
    setShowDistanceSlider(false);
    setShowRotateSlider(false);
    setShowMoveYSlider(false);
    setShowMoveXSlider(false);
  };

  const toggleSlider = (slider: "distance" | "rotate" | "moveY" | "moveX") => {
    let isOpening = false;
    if (slider === "distance") isOpening = !showDistanceSlider;
    else if (slider === "rotate") isOpening = !showRotateSlider;
    else if (slider === "moveY") isOpening = !showMoveYSlider;
    else if (slider === "moveX") isOpening = !showMoveXSlider;

    if (slider === "distance") setShowDistanceSlider(isOpening);
    else if (slider === "rotate") setShowRotateSlider(isOpening);
    else if (slider === "moveY") setShowMoveYSlider(isOpening);
    else if (slider === "moveX") setShowMoveXSlider(isOpening);

    if (isOpening) {
      setShowDistanceSlider(slider === "distance");
      setShowRotateSlider(slider === "rotate");
      setShowMoveYSlider(slider === "moveY");
      setShowMoveXSlider(slider === "moveX");
    }
  };

  const getOffsets = () => {
    if (!activeObject || !initialObjectPos || !cameraTransform)
      return { leftRight: 0, forward: 0 };
    const camRad = (cameraTransform.rotation[1] * Math.PI) / 180;
    const crx = Math.cos(camRad);
    const crz = -Math.sin(camRad);
    const fx = -Math.sin(camRad);
    const fz = -Math.cos(camRad);

    const dx = activeObject.position[0] - initialObjectPos[0];
    const dz = activeObject.position[2] - initialObjectPos[2];

    const leftRight = dx * crx + dz * crz;
    const forward = dx * fx + dz * fz;

    return { leftRight, forward };
  };

  const adjustSliderValue = (
    type: "distance" | "rotate" | "moveY" | "moveX",
    direction: 1 | -1,
  ) => {
    if (type === "distance") {
      if (arMode === "editing") {
        const newVal = Math.max(
          -15.0,
          Math.min(0.0, zPosition + direction * 0.1),
        );
        setZPosition(Math.round(newVal * 10) / 10);
      } else if (arMode === "object_editing") {
        const offsets = getOffsets();
        const newVal = Math.max(
          -5.0,
          Math.min(5.0, offsets.forward + direction * 0.1),
        );
        const roundedVal = Math.round(newVal * 10) / 10;

        if (activeObject && initialObjectPos && cameraTransform) {
          const camRad = (cameraTransform.rotation[1] * Math.PI) / 180;
          const crx = Math.cos(camRad);
          const crz = -Math.sin(camRad);
          const fx = -Math.sin(camRad);
          const fz = -Math.cos(camRad);

          setActiveObject({
            ...activeObject,
            position: [
              initialObjectPos[0] + offsets.leftRight * crx + roundedVal * fx,
              activeObject.position[1],
              initialObjectPos[2] + offsets.leftRight * crz + roundedVal * fz,
            ],
          });
        }
      }
    } else if (type === "rotate") {
      const currentVal =
        arMode === "editing" ? modelRotation : activeObject?.rotation || 0;
      const newVal = Math.max(-180, Math.min(180, currentVal + direction * 1));
      const roundedVal = Math.round(newVal);
      if (arMode === "editing") setModelRotation(roundedVal);
      else if (activeObject)
        setActiveObject({ ...activeObject, rotation: roundedVal });
    } else if (type === "moveY") {
      const currentVal =
        arMode === "editing" ? yPosition : activeObject?.position[1] || -1.5;
      const newVal = Math.max(
        -10.0,
        Math.min(1.0, currentVal + direction * 0.1),
      );
      const roundedVal = Math.round(newVal * 10) / 10;
      if (arMode === "editing") setYPosition(roundedVal);
      else if (activeObject) {
        setActiveObject({
          ...activeObject,
          position: [
            activeObject.position[0],
            roundedVal,
            activeObject.position[2],
          ],
        });
      }
    } else if (type === "moveX") {
      const offsets = getOffsets();
      const newVal = Math.max(
        -5.0,
        Math.min(5.0, offsets.leftRight + direction * 0.1),
      );
      const roundedVal = Math.round(newVal * 10) / 10;

      if (activeObject && initialObjectPos && cameraTransform) {
        const camRad = (cameraTransform.rotation[1] * Math.PI) / 180;
        const crx = Math.cos(camRad);
        const crz = -Math.sin(camRad);
        const fx = -Math.sin(camRad);
        const fz = -Math.cos(camRad);

        setActiveObject({
          ...activeObject,
          position: [
            initialObjectPos[0] + roundedVal * crx + offsets.forward * fx,
            activeObject.position[1],
            initialObjectPos[2] + roundedVal * crz + offsets.forward * fz,
          ],
        });
      }
    }
  };

  const currentScale =
    arMode === "editing" ? modelScale : activeObject?.scale || 1;
  const currentRotation =
    arMode === "editing" ? modelRotation : activeObject?.rotation || 0;
  const currentY =
    arMode === "editing" ? yPosition : activeObject?.position[1] || -1.5;

  const currentOffsets = getOffsets();
  const currentLeftRightOffset = currentOffsets.leftRight;
  const currentForwardOffset = currentOffsets.forward;

  const activeModelUri =
    typeof modelUrl === "string" && modelUrl.trim() !== ""
      ? modelUrl
      : DEFAULT_MODEL_URI;

  const displayTitle =
    typeof projectTitle === "string" && projectTitle.trim() !== ""
      ? projectTitle
      : "AR View";

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ViroARSceneNavigator
        key={activeModelUri}
        ref={arSceneRef}
        initialScene={{
          scene: () => (
            <HouseARScene
              arMode={arMode}
              setArMode={setArMode}
              placedTransform={placedTransform}
              modelUri={activeModelUri}
            />
          ),
        }}
        style={styles.arContainer}
        viroAppProps={{}}
      />

      <View style={styles.overlay}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.exitButton} onPress={handleExit}>
            <Ionicons name="arrow-back" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>
            {displayTitle}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        {!arInitialized && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#22B8B2" />
            <Text style={styles.loadingText}>Initializing AR...</Text>
          </View>
        )}

        {showObjectSelector && (
          <View style={styles.selectorOverlay}>
            <View style={styles.selectorContainer}>
              <View style={styles.selectorHeader}>
                <Text style={styles.selectorTitle}>Select an Object</Text>
                <TouchableOpacity onPress={() => setShowObjectSelector(false)}>
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <ScrollView
                style={styles.selectorList}
                showsVerticalScrollIndicator
              >
                {/* 🔧 UPDATED: Render Image instead of Ionicon for each object */}
                {objectModels.map((model) => (
                  <TouchableOpacity
                    key={model.key}
                    style={styles.selectorItem}
                    onPress={() => handleSelectAndPlaceObject(model.key)}
                  >
                    <Image
                      source={{ uri: model.image }}
                      style={styles.selectorImage}
                      resizeMode="contain"
                    />
                    <Text style={styles.selectorText}>{model.label}</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        )}

        {arInitialized &&
          (arMode === "editing" || arMode === "object_editing") && (
            <View style={styles.rightControlsContainer}>
              {(arMode === "editing" || arMode === "object_editing") && (
                <View style={styles.controlGroup}>
                  {showDistanceSlider && (
                    <View style={styles.verticalSliderWrapper}>
                      <TouchableOpacity
                        style={styles.sliderButton}
                        onPress={() => adjustSliderValue("distance", 1)}
                      >
                        <Ionicons name="add" size={18} color="#FFFFFF" />
                      </TouchableOpacity>

                      <View style={styles.sliderMiddleContainer}>
                        <Text style={styles.sliderValue}>
                          {arMode === "editing"
                            ? `${Math.abs(zPosition).toFixed(1)}m`
                            : `${currentForwardOffset.toFixed(1)}m`}
                        </Text>
                        <Slider
                          style={styles.verticalSlider}
                          minimumValue={arMode === "editing" ? -15.0 : -5.0}
                          maximumValue={arMode === "editing" ? 0.0 : 5.0}
                          step={0.1}
                          value={
                            arMode === "editing"
                              ? zPosition
                              : currentForwardOffset
                          }
                          onValueChange={(val) => {
                            if (arMode === "editing") {
                              setZPosition(val);
                            } else if (
                              activeObject &&
                              initialObjectPos &&
                              cameraTransform
                            ) {
                              const camRad =
                                (cameraTransform.rotation[1] * Math.PI) / 180;
                              const crx = Math.cos(camRad);
                              const crz = -Math.sin(camRad);
                              const fx = -Math.sin(camRad);
                              const fz = -Math.cos(camRad);
                              const offsets = getOffsets();
                              setActiveObject({
                                ...activeObject,
                                position: [
                                  initialObjectPos[0] +
                                    offsets.leftRight * crx +
                                    val * fx,
                                  activeObject.position[1],
                                  initialObjectPos[2] +
                                    offsets.leftRight * crz +
                                    val * fz,
                                ],
                              });
                            }
                          }}
                          minimumTrackTintColor="#22B8B2"
                          maximumTrackTintColor="rgba(255,255,255,0.3)"
                          thumbTintColor="#22B8B2"
                        />
                      </View>

                      <TouchableOpacity
                        style={styles.sliderButton}
                        onPress={() => adjustSliderValue("distance", -1)}
                      >
                        <Ionicons name="remove" size={18} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  )}
                  <TouchableOpacity
                    style={[
                      styles.circleButton,
                      showDistanceSlider && styles.activeButton,
                    ]}
                    onPress={() => toggleSlider("distance")}
                  >
                    <Ionicons
                      name={showDistanceSlider ? "close" : "telescope-sharp"}
                      size={24}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.controlGroup}>
                {showRotateSlider && (
                  <View style={styles.verticalSliderWrapper}>
                    <TouchableOpacity
                      style={styles.sliderButton}
                      onPress={() => adjustSliderValue("rotate", 1)}
                    >
                      <Ionicons name="add" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                    <View style={styles.sliderMiddleContainer}>
                      <Text style={styles.sliderValue}>
                        {currentRotation.toFixed(0)}°
                      </Text>
                      <Slider
                        style={styles.verticalSlider}
                        minimumValue={-180}
                        maximumValue={180}
                        step={1}
                        value={currentRotation}
                        onValueChange={(val) =>
                          arMode === "editing"
                            ? setModelRotation(val)
                            : setActiveObject({
                                ...activeObject!,
                                rotation: val,
                              })
                        }
                        minimumTrackTintColor="#22B8B2"
                        maximumTrackTintColor="rgba(255,255,255,0.3)"
                        thumbTintColor="#22B8B2"
                      />
                    </View>
                    <TouchableOpacity
                      style={styles.sliderButton}
                      onPress={() => adjustSliderValue("rotate", -1)}
                    >
                      <Ionicons name="remove" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                )}
                <TouchableOpacity
                  style={[
                    styles.circleButton,
                    showRotateSlider && styles.activeButton,
                  ]}
                  onPress={() => toggleSlider("rotate")}
                >
                  <Ionicons
                    name={showRotateSlider ? "close" : "reload"}
                    size={28}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.controlGroup}>
                {showMoveYSlider && (
                  <View style={styles.verticalSliderWrapper}>
                    <TouchableOpacity
                      style={styles.sliderButton}
                      onPress={() => adjustSliderValue("moveY", 1)}
                    >
                      <Ionicons name="add" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                    <View style={styles.sliderMiddleContainer}>
                      <Text style={styles.sliderValue}>
                        {currentY.toFixed(1)}m
                      </Text>
                      <Slider
                        style={styles.verticalSlider}
                        minimumValue={-10.0}
                        maximumValue={1.0}
                        step={0.1}
                        value={currentY}
                        onValueChange={(val) =>
                          arMode === "editing"
                            ? setYPosition(val)
                            : setActiveObject({
                                ...activeObject!,
                                position: [
                                  activeObject!.position[0],
                                  val,
                                  activeObject!.position[2],
                                ],
                              })
                        }
                        minimumTrackTintColor="#22B8B2"
                        maximumTrackTintColor="rgba(255,255,255,0.3)"
                        thumbTintColor="#22B8B2"
                      />
                    </View>
                    <TouchableOpacity
                      style={styles.sliderButton}
                      onPress={() => adjustSliderValue("moveY", -1)}
                    >
                      <Ionicons name="remove" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                )}
                <TouchableOpacity
                  style={[
                    styles.circleButton,
                    showMoveYSlider && styles.activeButton,
                  ]}
                  onPress={() => toggleSlider("moveY")}
                >
                  <Ionicons
                    name={showMoveYSlider ? "close" : "chevron-expand"}
                    size={30}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>
              </View>

              {arMode === "object_editing" && (
                <View style={styles.controlGroup}>
                  {showMoveXSlider && (
                    <View style={styles.verticalSliderWrapper}>
                      <TouchableOpacity
                        style={styles.sliderButton}
                        onPress={() => adjustSliderValue("moveX", 1)}
                      >
                        <Ionicons name="add" size={18} color="#FFFFFF" />
                      </TouchableOpacity>
                      <View style={styles.sliderMiddleContainer}>
                        <Text style={styles.sliderValue}>
                          {currentLeftRightOffset > 0.1
                            ? `R: ${currentLeftRightOffset.toFixed(1)}m`
                            : currentLeftRightOffset < -0.1
                              ? `L: ${Math.abs(currentLeftRightOffset).toFixed(1)}m`
                              : `C: 0.0m`}
                        </Text>
                        <Slider
                          style={styles.verticalSlider}
                          minimumValue={-5.0}
                          maximumValue={5.0}
                          step={0.1}
                          value={currentLeftRightOffset}
                          onValueChange={(val) => {
                            if (
                              activeObject &&
                              initialObjectPos &&
                              cameraTransform
                            ) {
                              const camRad =
                                (cameraTransform.rotation[1] * Math.PI) / 180;
                              const crx = Math.cos(camRad);
                              const crz = -Math.sin(camRad);
                              const fx = -Math.sin(camRad);
                              const fz = -Math.cos(camRad);
                              const offsets = getOffsets();
                              setActiveObject({
                                ...activeObject,
                                position: [
                                  initialObjectPos[0] +
                                    val * crx +
                                    offsets.forward * fx,
                                  activeObject.position[1],
                                  initialObjectPos[2] +
                                    val * crz +
                                    offsets.forward * fz,
                                ],
                              });
                            }
                          }}
                          minimumTrackTintColor="#22B8B2"
                          maximumTrackTintColor="rgba(255,255,255,0.3)"
                          thumbTintColor="#22B8B2"
                        />
                      </View>
                      <TouchableOpacity
                        style={styles.sliderButton}
                        onPress={() => adjustSliderValue("moveX", -1)}
                      >
                        <Ionicons name="remove" size={18} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  )}
                  <TouchableOpacity
                    style={[
                      styles.circleButton,
                      showMoveXSlider && styles.activeButton,
                    ]}
                    onPress={() => toggleSlider("moveX")}
                  >
                    <Ionicons
                      name={showMoveXSlider ? "close" : "swap-horizontal"}
                      size={30}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>
                </View>
              )}

              {arMode === "editing" ? (
                <TouchableOpacity
                  style={[styles.circleButton, styles.placeButton]}
                  onPress={handlePlaceModel}
                >
                  <Ionicons name="checkmark-done" size={30} color="#FFFFFF" />
                </TouchableOpacity>
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.circleButton, styles.cancelButton]}
                    onPress={handleCancelObject}
                  >
                    <Ionicons name="close" size={30} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.circleButton, styles.placeButton]}
                    onPress={handleConfirmObject}
                  >
                    <Ionicons name="checkmark-done" size={30} color="#FFFFFF" />
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

        {arInitialized && arMode === "placed" && (
          <View style={styles.placedContainer}>
            <Text style={styles.placedText}>
              Model locked! Walk around to tour in 360°.
            </Text>
            <View style={styles.placedButtonsRow}>
              <TouchableOpacity
                style={styles.placedActionButton}
                onPress={handleResetPlacement}
              >
                <Ionicons name="refresh" size={18} color="#FFFFFF" />
                <Text style={styles.placedActionText}>Adjust Again</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.placedActionButton}
                onPress={() => setShowObjectSelector(true)}
              >
                <Ionicons name="cube" size={18} color="#FFFFFF" />
                <Text style={styles.placedActionText}>Place Object</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function HouseARScene({
  arMode,
  setArMode,
  placedTransform,
  modelUri,
}: {
  arMode: "editing" | "placed" | "object_editing";
  setArMode: (mode: "editing" | "placed" | "object_editing") => void;
  placedTransform: {
    y: number;
    z: number;
    scale: number;
    rotation: number;
  } | null;
  modelUri: string;
}) {
  const modelScale = useARStore((state) => state.modelScale);
  const modelRotation = useARStore((state) => state.modelRotation);
  const yPosition = useARStore((state) => state.yPosition);
  const zPosition = useARStore((state) => state.zPosition);
  const activeObject = useARStore((state) => state.activeObject);
  const setActiveObject = useARStore((state) => state.setActiveObject);
  const placedObjects = useARStore((state) => state.placedObjects);
  const setCameraTransform = useARStore((state) => state.setCameraTransform);

  const finalScale = placedTransform ? placedTransform.scale : modelScale;
  const finalRotation = placedTransform
    ? placedTransform.rotation
    : modelRotation;
  const finalY = placedTransform ? placedTransform.y : yPosition;
  const finalZ = placedTransform ? placedTransform.z : zPosition;

  return (
    <ViroARScene
      onCameraTransformUpdate={(event) => {
        setCameraTransform({
          position: event.position,
          rotation: event.rotation,
        });
      }}
    >
      <ViroAmbientLight color="#ffffff" intensity={500} />
      <ViroDirectionalLight
        color="#ffffff"
        direction={[0, -1, -1]}
        intensity={1000}
        castsShadow={true}
      />

      <ViroNode
        position={[0, finalY, finalZ]}
        scale={[finalScale, finalScale, finalScale]}
        rotation={[0, finalRotation, 0]}
      >
        <Viro3DObject
          source={{ uri: modelUri }}
          resources={[]}
          type="GLB"
          position={[0, 0, 0]}
          rotation={[0, 0, 0]}
          scale={[1, 1, 1]}
          dragType="FixedToWorld"
        />
      </ViroNode>

      {placedObjects.map((obj) => (
        <ViroNode
          key={obj.id}
          position={obj.position}
          scale={[obj.scale, obj.scale, obj.scale]}
          rotation={[0, obj.rotation, 0]}
        >
          <Viro3DObject
            source={{ uri: obj.modelUri }}
            resources={[]}
            type="GLB"
            position={[0, 0, 0]}
            rotation={[0, 0, 0]}
            scale={[1, 1, 1]}
            dragType="FixedToWorld"
          />
        </ViroNode>
      ))}

      {activeObject && (
        <ViroNode
          position={activeObject.position}
          scale={[activeObject.scale, activeObject.scale, activeObject.scale]}
          rotation={[0, activeObject.rotation, 0]}
        >
          <Viro3DObject
            source={{ uri: activeObject.modelUri }}
            resources={[]}
            type="GLB"
            position={[0, 0, 0]}
            rotation={[0, 0, 0]}
            scale={[1, 1, 1]}
            dragType="FixedToWorld"
            onDrag={(dragToPos: [number, number, number]) =>
              setActiveObject({ ...activeObject, position: dragToPos })
            }
            onPinch={(pinchState: any, scaleFactor: number) => {
              if (pinchState === 2 || pinchState === 3) {
                setActiveObject({
                  ...activeObject,
                  scale: Math.max(
                    0.1,
                    Math.min(5.0, activeObject.scale * scaleFactor),
                  ),
                });
              }
            }}
            onRotate={(rotateState: any, rotationFactor: number) => {
              if (rotateState === 2 || rotateState === 3) {
                setActiveObject({
                  ...activeObject,
                  rotation: activeObject.rotation + rotationFactor,
                });
              }
            }}
            onError={(error: any) =>
              Alert.alert(
                "Load Error",
                "Failed to load 3D object. Check VS Code terminal.",
              )
            }
          />
        </ViroNode>
      )}
    </ViroARScene>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  arContainer: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    zIndex: 10,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 10,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
  },
  exitButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#FFFFFF",
    flex: 1,
    textAlign: "center",
  },
  rightControlsContainer: {
    position: "absolute",
    right: 20,
    bottom: 70,
    alignItems: "center",
    gap: 16,
  },
  controlGroup: { alignItems: "center" },
  verticalSliderWrapper: {
    position: "absolute",
    right: 65,
    bottom: 0,
    height: 240,
    width: 50,
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    paddingVertical: 12,
  },
  sliderButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 0,
  },
  sliderMiddleContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  verticalSlider: {
    width: 140,
    height: 40,
    transform: [{ rotate: "-90deg" }],
    marginTop: 15,
  },
  sliderValue: {
    position: "absolute",
    fontSize: 11,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 120,
  },
  circleButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  activeButton: { backgroundColor: "#22B8B2", borderColor: "#22B8B2" },
  placeButton: { backgroundColor: "#22B8B2", borderColor: "#22B8B2" },
  cancelButton: { backgroundColor: "#EF4444", borderColor: "#EF4444" },
  placedContainer: {
    position: "absolute",
    bottom: 70,
    alignSelf: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: "center",
    zIndex: 20,
  },
  placedText: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 12,
  },
  placedButtonsRow: { flexDirection: "row", gap: 12 },
  placedActionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#22B8B2",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  placedActionText: {
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
  selectorOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 30,
  },
  selectorContainer: {
    backgroundColor: "#1F3A5F",
    borderRadius: 16,
    padding: 24,
    width: "90%",
    maxHeight: "80%",
  },
  selectorHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  selectorTitle: {
    fontSize: 18,
    fontFamily: "Montserrat-ExtraBold",
    color: "#FFFFFF",
  },
  selectorList: { maxHeight: 400 },

  // 🔧 UPDATED: Styles for the new image-based selector items
  selectorItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 12,
  },
  selectorImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  selectorText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter-SemiBold",
    color: "#FFFFFF",
  },
});
