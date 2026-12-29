import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Separate pages, so each has its own address without any server setup.
  build: { rollupOptions: { input: ["index.html", "developers/index.html", "privacy/index.html", "extension/index.html"] } },
});
