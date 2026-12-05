import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, vi } from "vitest";
import type { AiHandoffPage } from "../src/ai-handoff.ts";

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
// at the overview address. Session storage holds page drafts that keep their own fields (a
// settlement draft keeps its currency, FLAKE-10): a draft a file left behind must not reach a
// later file's page.
beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

// The AI hand-off is module state, so with isolate: false an offer a test never took reaches a
// later file's page (an AI-filled journal editor hid ledger-reports' drilldown detail). Imported
// per test so it is the instance the pages use, also after vi.resetModules(). The table must name
// every hand-off page, so a new page that is left out fails the typecheck.
const handoffPages = {
  journals: true,
  tradeInvoices: true,
  tradeOrders: true,
  tradeQuotes: true,
  inventoryCounts: true,
  tradeSettlements: true,
} satisfies Record<AiHandoffPage, true>;
beforeEach(async () => {
  const { takeAiHandoff } = await import("../src/ai-handoff.ts");
  for (const page of Object.keys(handoffPages) as AiHandoffPage[]) takeAiHandoff(page, () => true);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
