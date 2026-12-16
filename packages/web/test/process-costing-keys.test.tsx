// FAMA-17 (D937 AC3): the process costing page by keyboard alone, and every kind of field's bound
// N passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProcessCostingField } from "@erp/core/contracts/process-costing";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  processCostingEn as en,
  processCostingZh as zh,
} from "../src/management/process-costing-labels.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
  type Language,
} from "./asset-interpret-blocked-support.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  cells,
  explain,
  field,
  noTable,
  type Text,
  table,
} from "./process-costing-support.ts";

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
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(zh[`processCosting.issue.${code}`]);
    expect(noTable(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["processCosting.explain"],
  reasonId: "process-costing-blocked",
  reason: `${t["processCosting.incomplete"]} ${t["processCosting.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("process costing's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["processCosting.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await table(t);
    fireEvent.change(field(t, "endingCompletion"), { target: { value: "100.01" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await table(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(field(t, "unitsCompleted"), { target: { value: "" } }),
    );
  });
});
