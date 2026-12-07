import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyPerImporter } from "./vite-copy-per-importer.ts";

export default defineConfig({
  plugins: [copyPerImporter(["src/ui/use-focus-after-change.ts"]), react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    cors: false,
    proxy: {
      "/api/v1": { target: "http://127.0.0.1:4180", changeOrigin: true },
    },
  },
  build: { outDir: "dist", emptyOutDir: true },
});
