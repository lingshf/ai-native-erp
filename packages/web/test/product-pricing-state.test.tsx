// FAMA-76 (D1310): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the nine fields,
// loading MA-33 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s cases, the two legal edits (case a, then case c), async row i:
// clearing TP (`required`) closes an open panel by itself (D1273 ②, as MA-32) and the reason names
// 目标价格, and the loaded path of A → B → A.
import type { ProductPricingField, ProductPricingInput } from "@erp/core/contracts/product-pricing";
import { ma33Contrasts, ma33Inputs, withMa33 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessKey, fieldCodes } from "../src/product-pricing/product-pricing-form.ts";
import { productPricingZh as zh } from "../src/product-pricing/product-pricing-labels.ts";
import {
  amount,
  claims,
  clearTargetPrice,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalMarkup,
  input,
  issueOf,
  lowerFullMarkup,
  mendTargetPrice,
  missingReason,
  open,
  openAndSend,
  panel,
  press,
  pricing,
  priceAtTarget,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  type,
  usable,
} from "./product-pricing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-33 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-33");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Focus on the open panel's collapse button. */
const focusInPanel = () =>
  within(panel() as HTMLElement)
    .getByRole("button", { name: interpretLabels.zh.collapse })
    .focus();

/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** The business key of company A with `input`. */
const keyOf = (input: ProductPricingInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [ProductPricingField, string][] = [
  ["directMaterials", "60.01"],
  ["directLabour", "30.01"],
  ["variableOverhead", "10.01"],
  ["fixedOverhead", "400000.01"],
  ["quantity", "10001"],
  ["fullCostMarkup", "30.01"],
  ["variableCostMarkup", "70.01"],
  ["targetPrice", "175.01"],
  ["targetMargin", "25.01"],
];

const gapAbove = () => claims()[0]?.includes("才能达到目标利润");
const priceAbove = () => claims()[1]?.includes("不高于") === false;

describe("FAMA-76 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-33");
    const head = screen.getByRole("heading", { name: zh["pp.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("pp-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读产品定价");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 单位直接材料; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("directMaterials"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the nine inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "productPricing", input: ma33Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-33", '"status"', '"claims"', '"result"', '"targetCost"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["pp.stale"]);
    type(input(name), ma33Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-33 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma33Contrasts.lowerFullMarkup.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["pp.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-76 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for m1 30 → 30.001 (now invalid) but not for 30.0, 030 or Q 010000", () => {
    const m30 = keyOf(withMa33({ fullCostMarkup: "30" }));
    expect(keyOf(withMa33({ fullCostMarkup: "30.001" }))).not.toBe(m30);
    expect(keyOf(withMa33({ fullCostMarkup: "30.0" }))).toBe(m30);
    expect(keyOf(withMa33({ fullCostMarkup: "030" }))).toBe(m30);
    expect(keyOf(withMa33({ quantity: "010000" }))).toBe(keyOf(ma33Inputs));
  });

  it.each([
    ["m1 30 → 30.0", "fullCostMarkup", "30", "30.0"],
    ["m1 30 → 030", "fullCostMarkup", "30", "030"],
    ["Q 10000 → 010000", "quantity", "10000", "010000"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, from, to) => {
    await answered(() => type(input(name), from));
    type(input(name), to);
    expect(stale()).toBe("");
    expect(pricing()).toHaveLength(9);
  });

  it("a′: m1 30 → 30.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("fullCostMarkup"), "30"));
    fractionalMarkup();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("fullCostMarkup")).toBe(zh["pp.issue.invalid"]);
    expect(pricing()).toEqual([]);
    expect(explain().title).toBe(fixReason("fullCostMarkup"));
  });

  it("legal edits: m1 20 (a) turns the full-price claim; then tm 20 and m1 25 (c) close the gap", async () => {
    await answered();
    expect(gapAbove()).toBe(true);
    expect(priceAbove()).toBe(true);
    lowerFullMarkup();
    expect(stale()).toBe(zh["pp.stale"]);
    expect(amount(3)).toBe("168.00");
    expect(gapAbove()).toBe(true);
    expect(claims()[1]).toBe("完全成本加成价格 168.00 不高于目标价格 175.00。");
    priceAtTarget();
    expect(stale()).toBe(zh["pp.stale"]);
    expect(amount(8)).toBe("0.00");
    expect(claims()[0]).toBe(
      "单位制造成本 140.00 不高于目标成本 140.00，按目标价格能达到目标利润。",
    );
    expect(claims()[1]).toBe("完全成本加成价格 175.00 不高于目标价格 175.00。");
  });
});

describe("FAMA-76 ✦ state table: cleared TP and the loaded path", () => {
  it("i, click: clearing TP closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("targetPrice").focus();
    clearTargetPrice();
    expect(pricing()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("targetPrice"));
    expectReblocked(missingReason("targetPrice"));
    mendTargetPrice();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when TP is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearTargetPrice();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“目标价格”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("targetPrice"));
  });

  it("loaded path: after an answer, TP cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearTargetPrice();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(pricing()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("targetPrice"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
