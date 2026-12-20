import { io } from "socket.io-client";
import { indexedStorage } from "../utils/indexedStorage.js";

let socket = null;
let isConnecting = false;

const getSocketURL = () => {
  const configuredUrl = import.meta.env.VITE_SOCKET_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, "");
  }

  if (import.meta.env.PROD) {
    return "https://varta-backend-1ra6.onrender.com";
  }

  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    if (hostname && hostname !== "") {
      return `${window.location.protocol}//${hostname}:8080`;
    }
  }

  return "http://localhost:8080";
};

const SOCKET_BASE = getSocketURL();

const getSocket = () => {
  if (socket && socket.connected) {
    return socket;
  }
  
  if (isConnecting) {
    return socket;
  }

  isConnecting = true;

  socket = io(SOCKET_BASE, {
    withCredentials: true,
    auth: (callback) => callback({ token: indexedStorage.getItem("token") }),
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
    path: "/socket.io",
    forceNew: false,
    transports: ['websocket', 'polling'],
  });

  socket.on("connect", () => {
    isConnecting = false;
  });

  socket.on("connect_error", (error) => {
    isConnecting = false;
  });

  socket.on("disconnect", (reason) => {
    isConnecting = false;
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    isConnecting = false;
  }
};

export default getSocket;
