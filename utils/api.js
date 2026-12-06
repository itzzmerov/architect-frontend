import axios from "axios";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";

// Reads the URL from app.json's "extra" field. 
// Falls back to a placeholder if not found.
const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl || "https://architect-db.onrender.com/api/";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000, // Increased slightly for mobile networks
});

// Request Interceptor: Automatically attach the JWT token to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync("access_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      // Silently fail to keep production logs clean
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle 401 Unauthorized (expired token) silently
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized (Token Expiration)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = await SecureStore.getItemAsync("refresh_token");

        if (refreshToken) {
          const response = await axios.post(
            `${API_BASE_URL}auth/token/refresh/`,
            { refresh: refreshToken }
          );

          await SecureStore.setItemAsync("access_token", response.data.access);
          originalRequest.headers.Authorization = `Bearer ${response.data.access}`;

          return api(originalRequest);
        } else {
          await SecureStore.deleteItemAsync("access_token");
          await SecureStore.deleteItemAsync("refresh_token");
        }
      } catch (refreshError) {
        await SecureStore.deleteItemAsync("access_token");
        await SecureStore.deleteItemAsync("refresh_token");
      }
    }

    // All console logs removed for a clean production build
    return Promise.reject(error);
  }
);

export default api;