import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Two separate pages, so each has its own address without any server setup.
  build: { rollupOptions: { input: ["index.html", "developers/index.html", "privacy/index.html"] } },
});
