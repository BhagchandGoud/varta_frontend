// src/utils/api.js
import axios from "axios";
import { indexedStorage } from "./indexedStorage.js";

const getApiBaseUrl = () => {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configuredUrl) {
    return `${configuredUrl.replace(/\/$/, "")}/api/v3`;
  }

  if (import.meta.env.PROD) {
    return "https://varta-backend-1ra6.onrender.com/api/v3";
  }

  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    if (hostname && hostname !== "") {
      return `${window.location.protocol}//${hostname}:8080/api/v3`;
    }
  }

  return "http://localhost:8080/api/v3";
};

const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// ============================================
// ✅ REQUEST INTERCEPTOR - Add token & log
// ============================================
apiClient.interceptors.request.use(
  (config) => {
    const token = indexedStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ERR_NETWORK") {
    }
    return Promise.reject(error);
  }
);

export default apiClient;
