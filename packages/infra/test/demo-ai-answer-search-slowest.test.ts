// AUDIT-13 (D1165, D1170, D1176): the claim-preserving search over `splitSearchScopes.slowest` —
// activityCosting, productMix, processCosting and expectedCreditLoss — split from
// demo-ai-answer-search.test.ts so each search file stays well under 15 s on CI Linux.
import { vi } from "vitest";
import { entriesSearchedIn } from "./support/demo-answer-search-scopes.ts";
import { describeSearchedScopes } from "./support/demo-answer-search-suite.ts";

// MA-7's answer picks its key products by exact fractions (D933 ⑧), the search's slowest step.
// A candidate's four answers share one `inputs` object, so they work the products out once.
vi.mock("@erp/core/application", async (importOriginal) => {
  const core = await importOriginal<typeof import("@erp/core/application")>();
  const extremes = new WeakMap<object, ReturnType<typeof core.activityCostingExtremes>>();
  const sharedExtremes: typeof core.activityCostingExtremes = (inputs) => {
    const found = extremes.get(inputs) ?? core.activityCostingExtremes(inputs);
    extremes.set(inputs, found);
    return found;
  };
  return { ...core, activityCostingExtremes: sharedExtremes };
});

describeSearchedScopes(entriesSearchedIn("slowest"));
