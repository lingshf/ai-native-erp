// FX-13b R3 capture config (evidence only): runs capture-fx13b.test.ts alone, outside the suite.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: fileURLToPath(new URL("../../..", import.meta.url)),
  test: {
    include: ["design/tasks/FX-13b-evidence/capture-fx13b.test.ts"],
    environment: "node",
    pool: "forks",
    testTimeout: 180_000,
    hookTimeout: 180_000,
  },
});
