// FAMA-24 (D993 AC3): the product mix page by keyboard alone, and every field's bound N passing and
// N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ma12ProductMix as ma12 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { productMixEn as en, productMixZh as zh } from "../src/management/product-mix-labels.ts";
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
  cell,
  cellName,
  explain,
  noResult,
  plan,
  ranking,
  removeName,
  whole,
  type Text,
} from "./product-mix-support.ts";

beforeEach(() => at("?sample=MA-12"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const quantities = () =>
  [...plan(zh).querySelectorAll("tbody tr")].map((row) => row.children[1]?.textContent);

describe("product mix by keyboard (FAMA-24)", () => {
  it("Tabs to a field, types, adds and removes a row, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await ranking(zh);
    tabTo(zh["productMix.capacity"]);
    type("999.00");
    expect(quantities()).toEqual(["500", "239", "0"]);
    tabTo(zh["productMix.addRow"]);
    press("Enter");
    expect(document.activeElement).toBe(cell(zh, 4, "label"));
    expect(noResult(zh)).toBeNull();
    tabTo(removeName(zh, 4));
    press("Enter");
    expect(document.activeElement?.textContent).toBe(zh["productMix.addRow"]);
    expect(quantities()).toEqual(["500", "239", "0"]);
    tabTo(`✦ ${zh["productMix.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.productMix.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({
      kind: "productMix",
      inputs: { ...ma12.inputs, capacity: "999.00" },
    });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("stops adding at 8 products and says so", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await ranking(zh);
    const add = screen.getByRole("button", { name: zh["productMix.addRow"] }) as HTMLButtonElement;
    for (let row = 4; row <= 8; row += 1) fireEvent.click(add);
    expect(screen.getByLabelText(cellName(zh, 8, "label"))).toBeTruthy();
    expect(add.disabled).toBe(true);
    expect(screen.getByText(zh["productMix.maxRows"])).toBeTruthy();
  });
});

const notDecimal = "请输入不小于 0、最多 2 位小数的数字。";
const tooLarge = (limit: string) => `超出上限（不超过 ${limit}）。`;

/** [field, the bound N, N+1, the message N+1 gets] (compared as text); every field appears. */
const bounds = [
  ["label", "名".repeat(40), "名".repeat(41), "名称填 1–40 个字，不能全是空格。"],
  ["unitPrice", "1000000000.00", "1000000000.01", tooLarge("1,000,000,000")],
  ["unitVariableCost", "12.25", "12.255", notDecimal],
  ["resourcePerUnit", "0.01", "0", "请输入大于 0 的数字。"],
  ["resourcePerUnit", "10000", "10000.01", tooLarge("10,000")],
  ["maxDemand", "1000000", "1000001", tooLarge("1,000,000")],
  ["maxDemand", "7", "7.5", "请输入不小于 0 的整数。"],
  ["capacity", "1000000", "1000000.01", tooLarge("1,000,000")],
  ["fixedCosts", "1000000000000.00", "1000000000000.01", tooLarge("1,000,000,000,000")],
] as const;

describe("product mix field bounds (FAMA-24)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await ranking(zh);
    (key === "capacity" || key === "fixedCosts" ? whole(zh, key) : cell(zh, 2, key)).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await ranking(zh)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noResult(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["productMix.explain"],
  reasonId: "product-mix-blocked",
  reason: `${t["productMix.incomplete"]} ${t["productMix.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("product mix's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["productMix.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await ranking(t);
    fireEvent.change(cell(t, 1, "resourcePerUnit"), { target: { value: "0" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await ranking(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(cell(t, 1, "unitPrice"), { target: { value: "" } }),
    );
  });
});
