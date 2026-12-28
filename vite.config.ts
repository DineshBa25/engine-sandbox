import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: { input: ["index.html", "aircraft.html", "jet.html", "a380.html", "fleet.html"] },
  },
});
