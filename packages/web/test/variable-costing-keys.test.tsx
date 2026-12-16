// FAMA-39 (D1090 AC5): the variable and absorption costing page by keyboard alone, and every
// field's bound N passing and N+1 refused on the page beside the field, read out by role="alert" —
// the same rule the unit and HTTP tests hold (D900).
import type { VariableCostingField } from "@erp/core/contracts/variable-costing";
import { ma16Refusals, ma16VariableCosting as ma16 } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { variableCostingEn as en } from "../src/management/variable-costing-labels-en.ts";
import { variableCostingZh as zh } from "../src/management/variable-costing-labels.ts";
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
  explain,
  field,
  fill,
  panel,
  summary,
  table,
  tabToField,
  type Text,
  variableTable,
} from "./variable-costing-support.ts";

beforeEach(() => at("?sample=MA-16"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

async function open() {
  serve();
  prefer("zh", false, "red");
  render(<App />);
  await variableTable(zh);
}

describe("variable costing by keyboard (FAMA-39)", () => {
  it("fills all nine inputs from blank and opens ✦ with Enter", async () => {
    at("");
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["variableCosting.field.unitPrice"]);
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    for (const [key, value] of Object.entries(ma16.inputs)) {
      tabToField(zh, key as VariableCostingField);
      type(value);
    }
    expect(summary(zh["variableCosting.measure.absorptionProfit"])).toBe("80,000.00");
    tabTo(`✦ ${zh["variableCosting.explain"]}`);
    press("Enter");
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "variableCosting", inputs: ma16.inputs });
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("refills the sample from its button after a field is cleared", async () => {
    await open();
    tabToField(zh, "unitPrice");
    type("");
    expect(table(zh, "variableTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.getElementById("variable-costing-blocked")?.textContent).toBe(
      `${zh["variableCosting.incomplete"]} ${zh["variableCosting.explainBlocked"]}`,
    );
    tabTo(zh["variableCosting.sample"]);
    press("Enter");
    expect(await variableTable(zh)).toBeTruthy();
  });
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const UNITS_MAX = "999999999";
const places = zh["variableCosting.issue.invalid_decimal"];
const whole = zh["variableCosting.issue.invalid_integer"];
const tooLarge = "不能超过 999,999,999.99。";

/** [field, the bound N, N+1, the message N+1 gets]; every field, both ends, on the sample. */
const bounds: readonly (readonly [VariableCostingField, string, string, string])[] = [
  ["unitPrice", "0.01", "0.00", "不能小于 0.01。"],
  ["unitPrice", MAX, PAST, tooLarge],
  ["unitPrice", "50.01", "50.001", places],
  ["unitVariableProductionCost", "0.00", "-0.01", "不能小于 0.00。"],
  ["unitVariableProductionCost", MAX, PAST, tooLarge],
  ["fixedManufacturingOverhead", "0.00", "-0.01", "不能小于 0.00。"],
  ["fixedManufacturingOverhead", MAX, PAST, tooLarge],
  ["unitVariableSellingAdmin", "0.00", "-0.01", "不能小于 0.00。"],
  ["unitVariableSellingAdmin", MAX, PAST, tooLarge],
  ["fixedSellingAdmin", "0.00", "-0.01", "不能小于 0.00。"],
  ["fixedSellingAdmin", MAX, "abc", places],
  ["beginningUnits", "0", "-0", "不能小于 0。"],
  ["beginningUnits", UNITS_MAX, "1000000000", "不能超过 999,999,999。"],
  ["beginningUnits", "2", "1.5", whole],
  ["beginningFixedOverheadPerUnit", "0.00", "12.00", zh["variableCosting.issue.not_applicable"]],
  ["productionUnits", "8000", "0", "不能小于 1。"],
  ["productionUnits", UNITS_MAX, "1000000000", "不能超过 999,999,999。"],
  ["salesUnits", "0", "-0", "不能小于 0。"],
  ["salesUnits", "10000", "10001", zh["variableCosting.issue.aboveAvailable"]],
  ["salesUnits", "8000", "1000000000", "不能超过 999,999,999。"],
];

describe("variable costing field bounds (FAMA-39)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    await open();
    const input = field(zh, key);
    const issue = () => document.getElementById(`variable-costing-${key}-issue`);
    fill(zh, { [key]: n });
    expect(issue()).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBeNull();
    fill(zh, { [key]: over });
    expect(issue()?.getAttribute("role")).toBe("alert");
    expect(issue()?.textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(issue()?.id);
    expect(table(zh, "variableTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it.each(Object.entries(ma16Refusals))(
    "refuses the task's %s case beside its field",
    async (_name, refusal) => {
      await open();
      fill(zh, refusal.inputs);
      const issue = document.getElementById(`variable-costing-${refusal.field}-issue`);
      expect(issue?.textContent).toBe(
        zh[
          refusal.code === "too_large"
            ? "variableCosting.issue.aboveAvailable"
            : "variableCosting.issue.not_applicable"
        ],
      );
      expect(table(zh, "absorptionTable")).toBeNull();
    },
  );
});

const blockedExplain = (
  language: Language,
  t: Text,
  why: "incomplete" | "fixFields",
): BlockedExplain => ({
  language,
  label: t["variableCosting.explain"],
  reasonId: "variable-costing-blocked",
  reason: `${t[`variableCosting.${why}`]} ${t["variableCosting.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("variable costing's blocked ✦ in %s (UI-18)", (language, t) => {
  const load = async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await variableTable(t);
  };

  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["variableCosting.sample"] });
    const page = blockedExplain(language, t, "incomplete");
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("asks to fix the fields when one is out of range", async () => {
    await load();
    fill(t, { salesUnits: "10001" });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t, "fixFields"));
  });

  it("closes the open panel when an input is cleared", async () => {
    await load();
    await expectPanelClosesWhenBlocked(blockedExplain(language, t, "incomplete"), () =>
      fireEvent.change(field(t, "unitPrice"), { target: { value: "" } }),
    );
  });
});
