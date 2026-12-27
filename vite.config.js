import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), cloudflare()],
  // Keep the production bundle compatible with Safari on iOS 15+.
  // Vite 8 otherwise defaults to Safari/iOS 16.4+.
  build: {
    target: ["safari15", "ios15"],
  },
});
