// FAMA-35 (D1068 AC3): the FVTPL vs FVOCI equity page by keyboard alone, and each field's bound N
// passing and N+1 refused on the page, read out by role="alert" — the same rule the unit and HTTP
// tests hold.
import { fa17FairValueInvestment as fa17 } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fairValueInvestmentZh as zh } from "../src/financial-instruments/fair-value-investment-labels.ts";
import { fairValueInvestmentEn as en } from "../src/financial-instruments/fair-value-investment-labels-en.ts";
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
  fairValue,
  field,
  journalTable,
  summary,
  type Text,
  table,
  tabToInput,
} from "./fair-value-investment-support.ts";

beforeEach(() => at("?sample=FA-17"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const retainedEarnings = () =>
  summary(zh["fairValueInvestment.fvociTitle"], zh["fairValueInvestment.fvoci.retainedEarnings"]);
const blocked = () => document.getElementById("fair-value-investment-blocked")?.textContent;

describe("FVTPL vs FVOCI equity by keyboard (FAMA-35)", () => {
  it("fills every input from blank by keyboard, adding periods, and opens ✦ with Enter", async () => {
    at("");
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["fairValueInvestment.field.purchasePrice"]);
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByText(zh["fairValueInvestment.noFairValues"])).toBeTruthy();
    for (const key of ["purchasePrice", "transactionCosts"] as const) {
      tabToInput(field(zh, key));
      type(fa17.inputs[key]);
    }
    for (const [index, value] of fa17.inputs.fairValues.entries()) {
      tabTo(zh["fairValueInvestment.addPeriod"]);
      press("Enter");
      tabToInput(fairValue(zh, index + 1));
      type(value);
    }
    for (const key of ["dividends", "disposalPrice"] as const) {
      tabToInput(field(zh, key));
      type(fa17.inputs[key]);
    }
    expect(retainedEarnings()).toBe("58,000.00");
    tabTo(`✦ ${zh["fairValueInvestment.explain"]}`);
    press("Enter");
    expect(
      await screen.findByText(interpretLabels.zh.scopes.fairValueInvestment.summary),
    ).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "fairValueInvestment", inputs: fa17.inputs });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("refills the sample from its button after a fair value is cleared", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    tabToInput(fairValue(zh, 2));
    type("");
    expect(table(zh, "fvociJournal")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(blocked()).toBe(
      `${zh["fairValueInvestment.incomplete"]} ${zh["fairValueInvestment.explainBlocked"]}`,
    );
    tabTo(zh["fairValueInvestment.sample"]);
    press("Enter");
    expect(await journalTable(zh)).toBeTruthy();
    expect(retainedEarnings()).toBe("58,000.00");
  });
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const tooLarge = "不能超过 999,999,999.99。";
const decimal = zh["fairValueInvestment.issue.invalid_decimal"];
const purchase = () => field(zh, "purchasePrice");
const costs = () => field(zh, "transactionCosts");
const firstFairValue = () => fairValue(zh, 1);
const dividends = () => field(zh, "dividends");
const price = () => field(zh, "disposalPrice");

/** [input, the bound N, N+1, the message N+1 gets] (D900). */
const bounds = [
  ["purchasePrice", purchase, "0.01", "0.00", "不能小于 0.01。"],
  ["purchasePrice", purchase, MAX, PAST, tooLarge],
  ["purchasePrice", purchase, "500000.25", "500000.255", decimal],
  ["transactionCosts", costs, "0.00", "-0.01", "不能小于 0.00。"],
  ["transactionCosts", costs, MAX, PAST, tooLarge],
  ["fairValues[0]", firstFairValue, "0.00", "-0.01", "不能小于 0.00。"],
  ["fairValues[0]", firstFairValue, MAX, PAST, tooLarge],
  ["fairValues[0]", firstFairValue, "530000.25", "530000.255", decimal],
  ["dividends", dividends, "0.00", "-0.01", "不能小于 0.00。"],
  ["dividends", dividends, MAX, PAST, tooLarge],
  ["disposalPrice", price, "0.00", "-0.01", "不能小于 0.00。"],
  ["disposalPrice", price, MAX, PAST, tooLarge],
  ["disposalPrice", price, "560000.25", "560000.255", decimal],
] as const;

describe("FVTPL vs FVOCI equity field bounds (FAMA-35)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (_, input, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    input().focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    type(over);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(message);
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(input().getAttribute("aria-describedby")).toBe(alert.id);
    expect(table(zh, "fvociJournal")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(blocked()).toBe(
      `${zh["fairValueInvestment.fixFields"]} ${zh["fairValueInvestment.explainBlocked"]}`,
    );
  });
});

type Reason = "incomplete" | "fixFields";
const blockedExplain = (language: Language, t: Text, why: Reason): BlockedExplain => ({
  language,
  label: t["fairValueInvestment.explain"],
  reasonId: "fair-value-investment-blocked",
  reason: `${t[`fairValueInvestment.${why}`]} ${t["fairValueInvestment.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("FVTPL vs FVOCI equity's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab while incomplete, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["fairValueInvestment.field.purchasePrice"]);
    const page = blockedExplain(language, t, "incomplete");
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when a field goes wrong, then says to fix the fields", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await journalTable(t);
    const page = blockedExplain(language, t, "fixFields");
    await expectPanelClosesWhenBlocked(page, () =>
      fireEvent.change(field(t, "purchasePrice"), { target: { value: "0.00" } }),
    );
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });
});
