import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, vi } from "vitest";

// FLAKE-09 (D531): 3000 ms still timed out under heavy load; 5000 ms is 1/3 of testTimeout.
const ASYNC_WAIT_MS = 5000;
configure({ asyncUtilTimeout: ASYNC_WAIT_MS });

// FLAKE-09: with isolate: false, the first lazy route load was timed inside the first findBy;
// preload it here. 60 s (D530): files after vi.resetModules() re-evaluate every route.
const PRELOAD_TIMEOUT_MS = 60_000;
const routeModules = import.meta.glob(["../src/{*,ui/components/index}.tsx", "!../src/main.tsx"]);

beforeAll(async () => {
  const loadRoutes = Object.values(routeModules);
  if (loadRoutes.length === 0) throw new Error("No route modules found to preload");
  await Promise.all(loadRoutes.map((load) => load()));
}, PRELOAD_TIMEOUT_MS);

// With isolate: false the address outlives a file. A page still settling when its test ends can
// rewrite it after the file's own reset (its router replaces `#/page?…`), so every test starts
// at the overview address.
beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
