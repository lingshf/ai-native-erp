import { createRequire } from "node:module";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyPerImporter } from "./vite-copy-per-importer.ts";

// NAV-01s: react-router exports only its development build, whose extra developer warnings and
// checks ship in the entry chunk. Its published production build has the same API without them.
const reactRouter = createRequire(import.meta.url)
  .resolve("react-router/package.json")
  .replace(/package\.json$/, "dist/production/index.mjs");

export default defineConfig(({ command, isSsrBuild }) => ({
  plugins: [
    copyPerImporter([
      "src/ui/use-focus-after-change.ts",
      "src/management/calculator-page.ts",
      "src/management/calculator-results.tsx",
      "src/ai-interpret/closed-panel.ts",
      "src/ui/this-month.ts",
      "core/src/contracts/gcd.ts",
      "core/src/contracts/grouped-decimal.ts",
    ]),
    react(),
  ],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    cors: false,
    proxy: {
      "/api/v1": { target: "http://127.0.0.1:4180", changeOrigin: true },
    },
  },
  // Only the client production build; the dev server, Vitest and SSR keep the normal entry.
  resolve:
    command === "build" && !isSsrBuild
      ? { alias: [{ find: /^react-router$/, replacement: reactRouter }] }
      : {},
  // NAV-01t: no JS preload table or helper in the entry chunk; a lazy page's imports load when its
  // chunk runs. Its CSS still loads with it.
  build: { outDir: "dist", emptyOutDir: true, modulePreload: false },
}));
