import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": {
        target: "https://ai-resume-roaster-production-17f1ff18.up.railway.app",
        changeOrigin: true,
      },
    },
  },
});
