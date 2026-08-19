import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
  build: {
    // Ship the built assets straight into the backend so a single Docker
    // image can serve both the API and the static frontend.
    outDir: "../backend/public",
    emptyOutDir: true,
  },
});
