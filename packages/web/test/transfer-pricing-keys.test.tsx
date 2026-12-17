// FAMA-27 (D1017 AC 3): the transfer-pricing page by keyboard alone, and every field's bound N
// passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TransferPricingField } from "@erp/core/contracts/transfer-pricing";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { transferPricingEn as en } from "../src/management/transfer-pricing-labels-en.ts";
import { transferPricingZh as zh } from "../src/management/transfer-pricing-labels.ts";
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
  figures,
  fill,
  noResult,
  row,
  type Text,
} from "./transfer-pricing-support.ts";

beforeEach(() => at("?sample=MA-14"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("transfer pricing by keyboard (FAMA-27)", () => {
  it("Tabs to a field, types, sees the figures change, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "green");
    render(<App />);
    expect((await row(zh, "成本加成价"))[1]).toBe("52.50");
    const markup = tabTo(zh["transfer.field.markupRate"]);
    expect(document.activeElement).toBe(markup);
    type("10");
    expect((await row(zh, "成本加成价")).slice(1, 2)).toEqual(["46.20"]);
    tabTo(`✦ ${zh["transfer.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.transferPricing.summary)).toBeTruthy();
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

const tooLarge = (limit: string) => zh["transfer.issue.too_large"].replace("{limit}", limit);
const billion = tooLarge("1,000,000,000");

/** [field, the bound N, N+1, the message N+1 gets]; every field appears, from the MA-14 sample. */
const bounds: readonly (readonly [TransferPricingField, string, string, string])[] = [
  ["quantity", "1000000000", "1000000001", billion],
  ["quantity", "1", "0", zh["transfer.issue.too_small"]],
  ["idleCapacity", "0", "-1", zh["transfer.issue.too_small_zero"]],
  ["idleCapacity", "1000000000", "1000000001", billion],
  ["idleCapacity", "6000", "6000.5", zh["transfer.issue.invalid_integer"]],
  ["marketPrice", "1000000000.00", "1000000000.01", billion],
  ["marketPrice", "0.01", "0", zh["transfer.issue.too_small"]],
  ["variableCost", "1000000000.00", "1000000000.01", billion],
  ["variableCost", "0", "-0.01", zh["transfer.issue.too_small_zero"]],
  ["fixedCostPerUnit", "1000000000.00", "1000000000.01", billion],
  ["fixedCostPerUnit", "12.25", "12.255", zh["transfer.issue.invalid_decimal"]],
  ["markupRate", "1000", "1000.01", tooLarge("1,000")],
  ["buyerOutsidePrice", "1000000000", "1000000000.01", billion],
];

describe("transfer-pricing field bounds (FAMA-27)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await figures(zh);
    field(zh, key).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await figures(zh)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noResult(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text, incomplete: boolean): BlockedExplain => ({
  language,
  label: t["transfer.explain"],
  reasonId: "transfer-blocked",
  reason: `${incomplete ? `${t["transfer.incomplete"]} ` : ""}${t["transfer.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("transfer pricing's blocked ✦ in %s (UI-18)", (language, t) => {
  const load = async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await figures(t);
  };
  const breakQuantity = () => fill(t, { quantity: "1.5" });

  it("on an empty page asks for all seven, takes Tab, ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["transfer.sample"] });
    const page = blockedExplain(language, t, true);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("asks only to fix the inputs when a filled field is invalid", async () => {
    await load();
    breakQuantity();
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t, false));
  });

  it("closes the open panel when a field becomes invalid", async () => {
    await load();
    await expectPanelClosesWhenBlocked(blockedExplain(language, t, false), breakQuantity);
  });
});
