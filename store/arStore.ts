import { create } from "zustand";

export type ARObject = {
  id: string;
  modelUri: string;
  position: [number, number, number];
  scale: number;
  rotation: number;
};

export type CameraTransform = {
  position: [number, number, number];
  rotation: [number, number, number];
};

interface ARState {
  modelScale: number;
  setModelScale: (scale: number) => void;
  modelRotation: number;
  setModelRotation: (rotation: number) => void;
  yPosition: number;
  setYPosition: (y: number) => void;
  zPosition: number;
  setZPosition: (z: number) => void;
  resetAR: () => void;

  activeObject: ARObject | null;
  setActiveObject: (obj: ARObject | null) => void;

  placedObjects: ARObject[];
  addPlacedObject: (obj: ARObject) => void;
  clearPlacedObjects: () => void;

  cameraTransform: CameraTransform | null;
  setCameraTransform: (transform: CameraTransform) => void;
}

export const useARStore = create<ARState>((set) => ({
  modelScale: 1.0,
  setModelScale: (scale: number) => set({ modelScale: scale }),
  modelRotation: 0,
  setModelRotation: (rotation: number) => set({ modelRotation: rotation }),
  yPosition: -1.5,
  setYPosition: (y: number) => set({ yPosition: y }),
  zPosition: -3,
  setZPosition: (z: number) => set({ zPosition: z }),

  activeObject: null,
  setActiveObject: (obj) => set({ activeObject: obj }),

  placedObjects: [],
  addPlacedObject: (obj) =>
    set((state) => ({ placedObjects: [...state.placedObjects, obj] })),
  clearPlacedObjects: () => set({ placedObjects: [] }),

  cameraTransform: null,
  setCameraTransform: (transform) => set({ cameraTransform: transform }),

  resetAR: () =>
    set({
      modelScale: 1.0,
      modelRotation: 0,
      yPosition: -1.5,
      zPosition: -3,
      activeObject: null,
      placedObjects: [],
      cameraTransform: null,
    }),
}));
