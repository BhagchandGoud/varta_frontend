// vite.config.js - With custom certificates
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import os from "os";

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  const preferredInterfaces = ['Wi-Fi', 'Ethernet', 'en0', 'wlan0', 'eth0'];
  const ipAddresses = [];
  
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (!net.internal && net.family === 'IPv4') {
        ipAddresses.push({
          name,
          address: net.address,
          isPreferred: preferredInterfaces.some(pref => name.includes(pref))
        });
      }
    }
  }
  
  const preferred = ipAddresses.find(ip => ip.isPreferred);
  if (preferred) {
    return preferred.address;
  }
  
  if (ipAddresses.length > 0) {
    return ipAddresses[0].address;
  }
  
  return 'localhost';
}

const localIp = getLocalIP();

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: process.env.VITE_BASE_PATH || '/',
  server: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 5173,
    allowedHosts: [process.env.RENDER_EXTERNAL_HOSTNAME || 'varta-frontend-5im6.onrender.com'],
    https: false,
    proxy: {
      "/api": {
        target: `http://${localIp}:5000`,
        changeOrigin: true,
      },
      "/socket.io": {
        target: `http://${localIp}:5000`,
        changeOrigin: true,
        ws: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    allowedHosts: [process.env.RENDER_EXTERNAL_HOSTNAME || 'varta-frontend-1.onrender.com'],
  },
  define: {
    global: 'globalThis',
  },
});