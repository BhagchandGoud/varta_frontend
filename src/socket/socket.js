import { io } from "socket.io-client";

let socket = null;
let isConnecting = false;

const getSocketURL = () => {
  const configuredUrl = import.meta.env.VITE_SOCKET_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, "");
  }

  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    if (hostname && hostname !== "") {
      return `${window.location.protocol}//${hostname}:5000`;
    }
  }

  return "http://localhost:5000";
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