// FAMA-33 (D1055 AC3): the debt-investment page by keyboard alone, and every field's bound N passing
// and N+1 refused on the page, read out by role="alert" — the same rule the unit and HTTP tests
// hold.
import { fa15DebtInvestment as fa15 } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { debtInvestmentZh as zh } from "../src/financial-instruments/debt-investment-labels.ts";
import { debtInvestmentEn as en } from "../src/financial-instruments/debt-investment-labels-en.ts";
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
  journalTable,
  summary,
  type Text,
  table,
  tabToField,
} from "./debt-investment-support.ts";

beforeEach(() => at("?sample=FA-15"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const initialAmount = () => summary(zh["debtInvestment.measure.initialAmount"]);
const fields = ["faceValue", "couponRatePercent", "periods", "price", "transactionCosts"] as const;

describe("debt investment by keyboard (FAMA-33)", () => {
  it("fills all five inputs from blank by keyboard and opens ✦ with Enter", async () => {
    at("");
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["debtInvestment.field.faceValue"]);
    for (const key of fields) expect(field(zh, key).value).toBe("");
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    for (const key of fields) {
      tabToField(zh, key);
      type(fa15.inputs[key]);
    }
    expect(initialAmount()).toBe("1,000,000.00");
    tabToField(zh, "transactionCosts");
    type("0");
    expect(initialAmount()).toBe("995,000.00");
    tabToField(zh, "transactionCosts");
    type(fa15.inputs.transactionCosts);
    tabTo(`✦ ${zh["debtInvestment.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.debtInvestment.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "debtInvestment", inputs: fa15.inputs });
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
    await journalTable(zh);
    tabToField(zh, "price");
    type("");
    expect(table(zh, "journalTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.getElementById("debt-investment-blocked")?.textContent).toBe(
      `${zh["debtInvestment.incomplete"]} ${zh["debtInvestment.explainBlocked"]}`,
    );
    tabTo(zh["debtInvestment.sample"]);
    press("Enter");
    expect(await journalTable(zh)).toBeTruthy();
    expect(initialAmount()).toBe("1,000,000.00");
  });
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const tooLarge = "不能超过 999,999,999.99。";

/** [field, the bound N, N+1, the message N+1 gets]; every field, both ends. */
const bounds = [
  ["faceValue", "0.01", "0.00", "不能小于 0.01。"],
  ["faceValue", MAX, PAST, tooLarge],
  ["price", "0.01", "0.00", "不能小于 0.01。"],
  ["price", MAX, PAST, tooLarge],
  ["price", "995000.25", "995000.255", zh["debtInvestment.issue.invalid_decimal"]],
  ["couponRatePercent", "0.00", "-0.01", "不能小于 0.00。"],
  ["couponRatePercent", "20.00", "20.01", "不能超过 20.00。"],
  ["periods", "1", "0", "不能小于 1。"],
  ["periods", "60", "61", "不能超过 60。"],
  ["periods", "12", "1.5", zh["debtInvestment.issue.invalid_integer"]],
  ["transactionCosts", "0", "-0.01", "不能小于 0.00。"],
  ["transactionCosts", MAX, PAST, tooLarge],
] as const;

describe("debt investment field bounds (FAMA-33)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    const input = field(zh, key);
    input.focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
    expect(table(zh, "journalTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["debtInvestment.explain"],
  reasonId: "debt-investment-blocked",
  reason: `${t["debtInvestment.incomplete"]} ${t["debtInvestment.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("debt investment's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["debtInvestment.field.faceValue"]);
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await journalTable(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(field(t, "price"), { target: { value: "" } }),
    );
  });
});
