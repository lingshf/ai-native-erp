// FAMA-28 (D1025 AC3): the deferred-tax page by keyboard alone, the five-item limit, and every
// field's bound N passing and N+1 refused on the page — the same rule the unit tests hold.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type DeferredTaxWholeField,
  deferredTaxWholeFields,
} from "@erp/core/contracts/deferred-tax";
import { fa11Contrasts, fa11DeferredTax as fa11 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { deferredTaxEn as en } from "../src/income-tax/deferred-tax-labels-en.ts";
import { deferredTaxZh as zh } from "../src/income-tax/deferred-tax-labels.ts";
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
  addButton,
  at,
  cell,
  cellName,
  differences,
  explain,
  fill,
  removeName,
  table,
  type Text,
  whole,
} from "./deferred-tax-support.ts";

beforeEach(() => at("?sample=FA-11"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const taxableIncome = () =>
  table(zh, "taxableTable")?.querySelector(".deferred-tax-total td")?.textContent;

/** Removes the sample's four items, bottom first, which leaves no result. */
const removeEveryRow = (t: Text) => {
  for (let row = 4; row >= 1; row -= 1)
    fireEvent.click(screen.getByRole("button", { name: removeName(t, row) }));
};

describe("deferred tax by keyboard (FAMA-28)", () => {
  it("Tabs to a field, types, adds and removes a row, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await differences(zh);
    tabTo(zh["deferredTax.field.exemptIncome"]);
    type("0.00");
    expect(taxableIncome()).toBe("1,030,000.00");
    tabTo(zh["deferredTax.addRow"]);
    press("Enter");
    expect(document.activeElement).toBe(cell(zh, 5, "item"));
    expect(table(zh, "differencesTable")).toBeNull();
    tabTo(removeName(zh, 5));
    press("Enter");
    expect(document.activeElement).toBe(addButton(zh));
    expect(taxableIncome()).toBe("1,030,000.00");
    tabTo(`✦ ${zh["deferredTax.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.deferredTax.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({
      kind: "deferredTax",
      inputs: { ...fa11.inputs, exemptIncome: "0.00" },
    });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("stops adding at 5 items and says so", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await differences(zh);
    fireEvent.click(addButton(zh));
    expect(screen.getByLabelText(cellName(zh, 5, "item"))).toBeTruthy();
    expect(addButton(zh).disabled).toBe(true);
    expect(screen.getByText(zh["deferredTax.maxRows"])).toBeTruthy();
  });

  it("asks for at least one item once every row is removed", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await differences(zh);
    removeEveryRow(zh);
    expect(screen.getByRole("alert").textContent).toBe(zh["deferredTax.issue.items_out_of_range"]);
    expect(table(zh, "differencesTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const tooLarge = zh["deferredTax.issue.too_large"];
const notDecimal = zh["deferredTax.issue.invalid_decimal"];

const isWholeField = (key: string): key is DeferredTaxWholeField =>
  (deferredTaxWholeFields as readonly string[]).includes(key);

/** [field, the bound N, N+1, the message N+1 gets]; every field appears. */
const bounds = [
  ["taxRate", "50.00", "50.01", zh["deferredTax.issue.too_large_rate"]],
  ["taxRate", "0.01", "0", zh["deferredTax.issue.too_small_rate"]],
  ["accountingProfit", "999999999.99", "1000000000.00", tooLarge],
  ["accountingProfit", "-999999999.99", "-1000000000.00", zh["deferredTax.issue.too_small_profit"]],
  ["nonDeductibleExpenses", "0", "-0.01", zh["deferredTax.issue.too_small"]],
  ["exemptIncome", "999999999.99", "1000000000.00", tooLarge],
  ["openingCarrying", "999999999.99", "1000000000.00", tooLarge],
  ["openingTaxBase", "0", "-0.01", zh["deferredTax.issue.too_small"]],
  ["closingCarrying", "1.23", "1.234", notDecimal],
  ["closingTaxBase", "999999999.99", "1000000000.00", tooLarge],
] as const;

describe("deferred tax field bounds (FAMA-28)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await differences(zh);
    const input = isWholeField(key) ? whole(zh, key) : cell(zh, 2, key);
    input.focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await differences(zh)).toBeTruthy();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(table(zh, "differencesTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("shows no result while a row has no item chosen", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await differences(zh);
    fireEvent.change(cell(zh, 1, "item"), { target: { value: "" } });
    expect(table(zh, "differencesTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

/** The ✦ is blocked without a result (`incomplete`) and on a tax loss (`explainTaxLoss`). */
const blockedExplain = (
  language: Language,
  t: Text,
  why: "incomplete" | "explainTaxLoss",
): BlockedExplain => ({
  language,
  label: t["deferredTax.explain"],
  reasonId: "deferred-tax-blocked",
  reason: `${t[`deferredTax.${why}`]} ${t["deferredTax.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("deferred tax's blocked ✦ in %s (UI-18)", (language, t) => {
  it("without a result is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await differences(t);
    removeEveryRow(t);
    const page = blockedExplain(language, t, "incomplete");
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("on a tax loss is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await differences(t);
    fill(t, fa11Contrasts.taxLoss.inputs);
    expect(await differences(t)).toBeTruthy();
    const page = blockedExplain(language, t, "explainTaxLoss");
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when the inputs become a tax loss", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await differences(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t, "explainTaxLoss"), () =>
      fill(t, fa11Contrasts.taxLoss.inputs),
    );
  });
});
