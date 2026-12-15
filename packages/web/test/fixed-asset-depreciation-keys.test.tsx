// FAMA-38 (D1086 AC3): the depreciation methods page by keyboard alone, and every field's bound N
// passing and N+1 refused on the page beside the field, read out by role="alert" — the same rule the
// unit and HTTP tests hold (D900).
import { fa20FixedAssetDepreciation as fa20 } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fixedAssetDepreciationZh as zh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  comparisonTable,
  explain,
  field,
  radio,
  space,
  summary,
  table,
  tabToElement,
  tabToField,
} from "./fixed-asset-depreciation-support.ts";

beforeEach(() => at("?sample=FA-20"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const firstYear = (method: string) =>
  summary(zh["depreciation.measure.firstYear"].replace("{method}", method));
const amounts = ["cost", "residualValue", "usefulLifeYears"] as const;

describe("depreciation by keyboard (FAMA-38)", () => {
  it("fills all inputs from blank, picks the method by Space and opens ✦ with Enter", async () => {
    at("");
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["depreciation.field.cost"]);
    for (const key of amounts) expect(field(zh, key).value).toBe("");
    expect(radio(zh, "straightLine").checked).toBe(true);
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    for (const key of amounts) {
      tabToField(zh, key);
      type(fa20.inputs[key]);
    }
    expect(firstYear(zh["depreciation.method.straightLine"])).toBe("19,200.00");
    tabToElement(radio(zh, "doubleDeclining"), "doubleDeclining");
    space();
    expect(firstYear(zh["depreciation.method.doubleDeclining"])).toBe("40,000.00");
    tabTo(`✦ ${zh["depreciation.explain"]}`);
    press("Enter");
    const told = interpretLabels.zh.scopes.fixedAssetDepreciation.summary;
    expect(await screen.findByText(told)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "fixedAssetDepreciation", inputs: fa20.inputs });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("refills the sample from its button after a field is cleared", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparisonTable(zh);
    tabToField(zh, "cost");
    type("");
    expect(table(zh, "comparisonTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.getElementById("depreciation-blocked")?.textContent).toBe(
      `${zh["depreciation.incomplete"]} ${zh["depreciation.explainBlocked"]}`,
    );
    tabTo(zh["depreciation.sample"]);
    press("Enter");
    expect(await comparisonTable(zh)).toBeTruthy();
    expect(firstYear(zh["depreciation.method.doubleDeclining"])).toBe("40,000.00");
  });
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const places = zh["depreciation.issue.invalid_decimal"];
const long = "1".repeat(41);

/** [field, the bound N, N+1, the message N+1 gets]; every field, both ends. */
const bounds: readonly (readonly [(typeof amounts)[number], string, string, string])[] = [
  ["cost", "4000.01", "0.00", "不能小于 0.01。"],
  ["cost", MAX, PAST, "不能超过 999,999,999.99。"],
  ["cost", "100000.01", "100000.001", places],
  ["cost", "100000.00", long, places],
  ["residualValue", "0.00", "-0.01", "不能小于 0.00。"],
  ["residualValue", "99999.99", "100000.00", "必须小于原值。"],
  ["residualValue", "4000.01", "4000.001", places],
  ["usefulLifeYears", "1", "0", "不能小于 1。"],
  ["usefulLifeYears", "50", "51", "不能超过 50。"],
  ["usefulLifeYears", "5", "1.5", zh["depreciation.issue.invalid_integer"]],
];

describe("depreciation field bounds (FAMA-38)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparisonTable(zh);
    const input = field(zh, key);
    const issue = () => document.getElementById(`depreciation-${key}-issue`);
    input.focus();
    type(n);
    expect(issue()).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBeNull();
    type(over);
    expect(issue()?.getAttribute("role")).toBe("alert");
    expect(issue()?.textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(issue()?.id);
    expect(table(zh, "comparisonTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});
