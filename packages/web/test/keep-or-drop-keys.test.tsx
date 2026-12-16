// FAMA-23 (D980 AC): the keep-or-drop page by keyboard alone, and every kind of field's bound N
// passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KeepOrDropField } from "@erp/core/contracts/keep-or-drop";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { keepOrDropEn as en, keepOrDropZh as zh } from "../src/management/keep-or-drop-labels.ts";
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
  product,
  type Text,
} from "./keep-or-drop-support.ts";

beforeEach(() => at("?sample=MA-11"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("keep-or-drop by keyboard (FAMA-23)", () => {
  it("Tabs to a field, types, sees the decision change, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "green");
    render(<App />);
    await product(zh);
    const income = tabTo(zh["keepOrDrop.field.alternativeIncome"]);
    expect(document.activeElement).toBe(income);
    type("60000.00");
    expect(decision()).toBe("✖ 停产");
    tabTo(`✦ ${zh["keepOrDrop.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.keepOrDrop.summary)).toBeTruthy();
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

const tooLarge = "超出上限（不超过 1,000,000,000,000）。";
const tooSmall = "低于下限（不低于 −1,000,000,000,000）。";
const notDecimal = "请输入不小于 0、最多 2 位小数的数字。";
const maxAmount = "1000000000000.00";
const overAmount = "1000000000000.01";

/** [field, the bound N, N+1, the message N+1 gets] (compared as text); every field appears. */
const bounds: readonly (readonly [KeepOrDropField, string, string, string])[] = [
  ["revenue", maxAmount, overAmount, tooLarge],
  ["variableCost", "0", "-0.01", notDecimal],
  ["avoidableFixedCost", "12.25", "12.255", notDecimal],
  ["allocatedFixedCost", maxAmount, overAmount, tooLarge],
  ["alternativeIncome", maxAmount, overAmount, tooLarge],
  ["otherProductsProfit", maxAmount, overAmount, tooLarge],
  ["otherProductsProfit", `-${maxAmount}`, `-${overAmount}`, tooSmall],
];

describe("keep-or-drop field bounds (FAMA-23)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await product(zh);
    field(zh, key).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await product(zh)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noResult(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["keepOrDrop.explain"],
  reasonId: "keep-or-drop-blocked",
  reason: `${t["keepOrDrop.incomplete"]} ${t["keepOrDrop.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("keep-or-drop's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["keepOrDrop.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await product(t);
    fireEvent.change(field(t, "variableCost"), { target: { value: "-0.01" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await product(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(field(t, "revenue"), { target: { value: "" } }),
    );
  });
});
