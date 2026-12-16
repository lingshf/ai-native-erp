// FAMA-21 (D959 AC): the make-or-buy page by keyboard alone, and every kind of field's bound N
// passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MakeOrBuyField } from "@erp/core/contracts/make-or-buy";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { makeOrBuyEn as en, makeOrBuyZh as zh } from "../src/management/make-or-buy-labels.ts";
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
  decision,
  explain,
  field,
  noResult,
  relevant,
  type Text,
} from "./make-or-buy-support.ts";

beforeEach(() => at("?sample=MA-10"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("make-or-buy by keyboard (FAMA-21)", () => {
  it("Tabs to a field, types, sees the decision change, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "green");
    render(<App />);
    await relevant(zh);
    const income = tabTo(zh["makeOrBuy.field.idleCapacityIncome"]);
    expect(document.activeElement).toBe(income);
    type("0.00");
    expect(decision()).toBe("⚙ 自制");
    tabTo(`✦ ${zh["makeOrBuy.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.makeOrBuy.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    await screen.findByText("演示解读：MA-1");
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });
});

const unitsTooLarge = "超出上限（不超过 1,000,000,000）。";
const amountTooLarge = "超出上限（不超过 1,000,000,000,000）。";
const notDecimal = "请输入不小于 0、最多 2 位小数的数字。";
const maxAmount = "1000000000000.00";
const overAmount = "1000000000000.01";

/** [field, the bound N, N+1, the message N+1 gets] (compared as text); every field appears. */
const bounds: readonly (readonly [MakeOrBuyField, string, string, string])[] = [
  ["requiredUnits", "1000000000", "1000000001", unitsTooLarge],
  ["requiredUnits", "1", "0", "需要量至少 1 件。"],
  ["requiredUnits", "11000", "11000.5", "请输入不小于 1 的整数。"],
  ["directMaterials", "0", "-0.01", notDecimal],
  ["directLabor", "12.25", "12.255", notDecimal],
  ["variableOverhead", maxAmount, overAmount, amountTooLarge],
  ["avoidableFixedCost", maxAmount, overAmount, amountTooLarge],
  ["allocatedFixedCost", maxAmount, overAmount, amountTooLarge],
  ["purchasePrice", maxAmount, overAmount, amountTooLarge],
  ["idleCapacityIncome", maxAmount, overAmount, amountTooLarge],
];

describe("make-or-buy field bounds (FAMA-21)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await relevant(zh);
    field(zh, key).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await relevant(zh)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noResult(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["makeOrBuy.explain"],
  reasonId: "make-or-buy-blocked",
  reason: `${t["makeOrBuy.incomplete"]} ${t["makeOrBuy.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("make-or-buy's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["makeOrBuy.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await relevant(t);
    fireEvent.change(field(t, "requiredUnits"), { target: { value: "0" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await relevant(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(field(t, "requiredUnits"), { target: { value: "" } }),
    );
  });
});
