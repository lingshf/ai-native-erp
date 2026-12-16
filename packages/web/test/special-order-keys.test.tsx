// FAMA-19 (D945 AC): the special order page by keyboard alone, and every kind of field's bound N
// passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SpecialOrderField } from "@erp/core/contracts/special-order";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  specialOrderEn as en,
  specialOrderZh as zh,
} from "../src/management/special-order-labels.ts";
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
  fill,
  incremental,
  noResult,
  type Text,
} from "./special-order-support.ts";

beforeEach(() => at("?sample=MA-9"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("special order by keyboard (FAMA-19)", () => {
  it("Tabs to a field, types, sees the decision change, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "green");
    render(<App />);
    await incremental(zh);
    const units = tabTo(zh["specialOrder.field.orderUnits"]);
    expect(document.activeElement).toBe(units);
    type("1500");
    expect(decision()).toBe("✓ 接受");
    tabTo(`✦ ${zh["specialOrder.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.specialOrder.summary)).toBeTruthy();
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
const notInteger = "请输入不小于 0 的整数。";
const big = { capacityUnits: "1000000000", regularUnits: "0", orderUnits: "1" };

/** [field, the bound N, N+1, the message N+1 gets, other fields set first] (compared as text). */
const bounds: readonly (readonly [
  SpecialOrderField,
  string,
  string,
  string,
  Partial<Record<SpecialOrderField, string>>,
])[] = [
  ["capacityUnits", "1000000000", "1000000001", unitsTooLarge, big],
  ["capacityUnits", "10000", "10000.5", notInteger, {}],
  ["regularUnits", "0", "-1", notInteger, {}],
  ["orderUnits", "1000000000", "1000000001", unitsTooLarge, big],
  ["orderUnits", "1", "0", "订单数量至少 1 件。", {}],
  ["orderUnits", "10000", "10001", "订单数量不能超过正常生产能力。", { regularUnits: "0" }],
  ["regularUnits", "10000", "10001", "正常销量不能超过正常生产能力。", {}],
  ["regularPrice", "1000000000000.00", "1000000000000.01", amountTooLarge, {}],
  ["unitVariableCost", "0", "-0.01", notDecimal, {}],
  ["fixedCost", "12.25", "12.255", notDecimal, {}],
  ["orderPrice", "1000000000000.00", "1000000000000.01", amountTooLarge, {}],
  ["specificFixedCost", "1000000000000.00", "1000000000000.01", amountTooLarge, {}],
];

describe("special order field bounds (FAMA-19)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message, first) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await incremental(zh);
    fill(zh, first);
    field(zh, key).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await incremental(zh)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noResult(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["specialOrder.explain"],
  reasonId: "special-order-blocked",
  reason: `${t["specialOrder.incomplete"]} ${t["specialOrder.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("special order's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["specialOrder.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await incremental(t);
    fireEvent.change(field(t, "orderUnits"), { target: { value: "0" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await incremental(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(field(t, "orderUnits"), { target: { value: "" } }),
    );
  });
});
