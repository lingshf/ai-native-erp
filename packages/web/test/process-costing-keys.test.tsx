// FAMA-17 (D937 AC3): the process costing page by keyboard alone, and every kind of field's bound
// N passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProcessCostingField } from "@erp/core/contracts/process-costing";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { processCostingZh as zh } from "../src/management/process-costing-labels.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import { at, cells, explain, field, noTable, table } from "./process-costing-support.ts";

beforeEach(() => at("?sample=MA-8"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("process costing by keyboard (FAMA-17)", () => {
  it("Tabs to a field, types, Tabs to ✦ and opens the panel with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await table(zh);
    const completed = tabTo(zh["processCosting.field.unitsCompleted"]);
    expect(document.activeElement).toBe(completed);
    type("150");
    expect(cells(await table(zh))[0]?.[2]).toBe(
      zh["processCosting.notApplicable.openingNotCompleted"],
    );
    tabTo(`✦ ${zh["processCosting.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.processCosting.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
  });
});

/** [field, the bound N, N+1, the issue N+1 gets] for each kind of field (D911 ①: compared as text). */
const bounds: readonly (readonly [
  ProcessCostingField,
  string,
  string,
  "invalid_decimal" | "too_large",
])[] = [
  ["endingCompletion", "100", "100.01", "too_large"],
  ["endingCompletion", "0", "-0.01", "invalid_decimal"],
  ["endingCompletion", "40.25", "40.255", "invalid_decimal"],
  ["unitsStarted", "1000000000", "1000000000.000001", "too_large"],
  ["unitsStarted", "1000.000001", "1000.0000001", "invalid_decimal"],
  ["currentMaterials", "1000000000000", "1000000000000.01", "too_large"],
  ["currentMaterials", "26000.25", "26000.255", "invalid_decimal"],
];

describe("process costing field bounds (FAMA-17)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, code) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await table(zh);
    field(zh, key).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await table(zh)).toBeTruthy();
    expect(explain(zh).disabled).toBe(false);
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(zh[`processCosting.issue.${code}`]);
    expect(noTable(zh)).toBeNull();
    expect(explain(zh).disabled).toBe(true);
  });
});
