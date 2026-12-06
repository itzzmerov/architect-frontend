import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import api from "../utils/api";
import websocketService from "../utils/websocket";

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  isAuthenticated: false,

  loadToken: async () => {
    try {
      const token = await SecureStore.getItemAsync("access_token");
      if (token) {
        set({ token, isAuthenticated: true });
        await get().fetchUser();
      }
    } catch (error) {
      // Silently fail on load token error
    }
  },

  fetchUser: async () => {
    try {
      const response = await api.get("auth/me/");
      set({ user: response.data });
    } catch (error) {
      await get().logout();
    }
  },

  setUser: (user) => {
    set({ user });
  },

  updateProfile: async (profileData) => {
    try {
      const response = await api.put("auth/profile/", profileData);
      set({ user: response.data });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        errors: error.response?.data || { non_field_errors: ["Network Error"] },
      };
    }
  },

  uploadProfilePicture: async (imageUri) => {
    try {
      const formData = new FormData();
      formData.append("profile_picture", {
        uri: imageUri,
        type: "image/jpeg",
        name: "profile.jpg",
      });

      const response = await api.post("auth/profile/picture/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const updatedUser = {
        ...get().user,
        profile_picture: response.data.profile_picture,
      };
      set({ user: updatedUser });

      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        errors: error.response?.data || { non_field_errors: ["Network Error"] },
      };
    }
  },

  register: async (userData) => {
    set({ isLoading: true });
    try {
      const response = await api.post("auth/register/", userData);
      const { user, tokens } = response.data;

      await SecureStore.setItemAsync("access_token", tokens.access);
      await SecureStore.setItemAsync("refresh_token", tokens.refresh);

      set({
        user,
        token: tokens.access,
        isAuthenticated: true,
        isLoading: false,
      });
      return { success: true };
    } catch (error) {
      set({ isLoading: false });
      if (error.response)
        return { success: false, errors: error.response.data };
      return {
        success: false,
        errors: { non_field_errors: ["Network Error"] },
      };
    }
  },

  login: async (username, password) => {
    set({ isLoading: true });
    try {
      const response = await api.post("auth/login/", { username, password });

      const { tokens, user } = response.data;
      const access = tokens.access;
      const refresh = tokens.refresh;

      await SecureStore.setItemAsync("access_token", access);
      await SecureStore.setItemAsync("refresh_token", refresh);

      set({
        user,
        token: access,
        isAuthenticated: true,
        isLoading: false,
      });

      return { success: true };
    } catch (error) {
      set({ isLoading: false });

      if (error.response) {
        return { success: false, errors: error.response.data };
      }
      return {
        success: false,
        errors: { non_field_errors: ["Network Error"] },
      };
    }
  },

  logout: async () => {
    websocketService.disconnect();

    await SecureStore.deleteItemAsync("access_token");
    await SecureStore.deleteItemAsync("refresh_token");
    set({ user: null, token: null, isAuthenticated: false });
  },
}));