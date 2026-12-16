// FAMA-25 (D994 AC): the profit-appropriation page by keyboard alone, and every kind of field's bound
// N passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProfitAppropriationField } from "@erp/core/contracts/profit-appropriation";
import { fa10Contrasts } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { profitAppropriationZh as zh } from "../src/equity/profit-appropriation-labels.ts";
import { profitAppropriationEn as en } from "../src/equity/profit-appropriation-labels-en.ts";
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
  noResult,
  rows,
  steps,
  type Text,
} from "./profit-appropriation-support.ts";

beforeEach(() => at("?sample=FA-10"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const endingRetained = async () => (rows(await steps(zh)).at(-1) ?? [])[1];

describe("profit appropriation by keyboard (FAMA-25)", () => {
  it("Tabs to a field, types, sees the ending balance change, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "green");
    render(<App />);
    expect(await endingRetained()).toBe("50,500.00");
    const dividends = tabTo(zh["appropriation.field.dividends"]);
    expect(document.activeElement).toBe(dividends);
    type("110500.00");
    expect(await endingRetained()).toBe("0.00");
    tabTo(`✦ ${zh["appropriation.explain"]}`);
    press("Enter");
    expect(
      await screen.findByText(interpretLabels.zh.scopes.profitAppropriation.summary),
    ).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });
});

const tooLarge = "超出上限（不超过 1,000,000,000,000）。";
const tooSmall = "低于下限（不低于 −1,000,000,000,000）。";
const signed = "请输入最多 2 位小数的数字。";
const notDecimal = "请输入不小于 0、最多 2 位小数的数字。";
const notPercent = "请输入 0 到 100、最多 2 位小数的百分比。";
const maxAmount = "1000000000000.00";
const overAmount = "1000000000000.01";

/**
 * [field, the bound N, N+1, the message N+1 gets]; every field appears. They start from the
 * `lossForward` contrast, whose zero dividend leaves the amounts free to reach their own bounds.
 */
const bounds: readonly (readonly [ProfitAppropriationField, string, string, string])[] = [
  ["openingRetained", maxAmount, overAmount, tooLarge],
  ["netProfit", `-${maxAmount}`, `-${overAmount}`, tooSmall],
  ["netProfit", "150000.25", "150000.255", signed],
  ["dividends", "0", "-0.01", notDecimal],
  ["statutoryRate", "100", "100.01", "不超过 100%。"],
  ["statutoryCapRatio", "0", "-0.01", notPercent],
  ["statutoryReserveBalance", maxAmount, overAmount, tooLarge],
  ["registeredCapital", "0.01", "0", "注册资本须大于 0。"],
  ["discretionaryRate", "12.25", "12.255", notPercent],
];

describe("profit-appropriation field bounds (FAMA-25)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await steps(zh);
    fill(zh, fa10Contrasts.lossForward.inputs);
    field(zh, key).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await steps(zh)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noResult(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["appropriation.explain"],
  reasonId: "appropriation-blocked",
  reason: `${t["appropriation.incomplete"]} ${t["appropriation.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("profit appropriation's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["appropriation.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await steps(t);
    fireEvent.change(field(t, "openingRetained"), { target: { value: overAmount } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await steps(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(field(t, "netProfit"), { target: { value: "" } }),
    );
  });
});
