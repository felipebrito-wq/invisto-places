import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./client", import.meta.url));

export default defineConfig({
  root,
  plugins: [react(), tailwind()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./client/src", import.meta.url)),
      "@engine": fileURLToPath(new URL("./engine", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // ponytail: dev proxy keeps the API key server-side — browser only ever hits /api.
    proxy: { "/api": "http://localhost:3001" },
  },
  build: { outDir: fileURLToPath(new URL("./dist", import.meta.url)), emptyOutDir: true },
});
