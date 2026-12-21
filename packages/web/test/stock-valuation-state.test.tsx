// FAMA-72 (D1290): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the four fields,
// loading MA-31 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s cases, the two legal edits (cases a and b), the whole-set rule
// (n4) with the panel open, async row i: clearing D0 (`required`) closes an open panel by itself
// (D1273 ②, as MA-30) and the reason names 最近一期每股股利, and the loaded path of A → B → A.
import type { StockValuationField, StockValuationInput } from "@erp/core/contracts/stock-valuation";
import { ma31Contrasts, ma31Inputs, withMa31 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessKey, fieldCodes } from "../src/stock-valuation/stock-valuation-form.ts";
import { stockValuationZh as zh } from "../src/stock-valuation/stock-valuation-labels.ts";
import {
  amount,
  claims,
  clearDividend,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalGrowth,
  growthAtReturn,
  input,
  issueOf,
  mendDividend,
  mendGrowth,
  missingReason,
  noGrowth,
  open,
  openAndSend,
  panel,
  press,
  priceAtValue,
  rules,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  type,
  usable,
  valuation,
} from "./stock-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-31 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-31");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** The business key of company A with `input`. */
const keyOf = (input: StockValuationInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [StockValuationField, string][] = [
  ["dividend", "2.01"],
  ["growthRate", "5.01"],
  ["requiredReturn", "10.01"],
  ["price", "40.01"],
];

describe("FAMA-72 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-31");
    const head = screen.getByRole("heading", { name: zh["sv.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读股票价值评估");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 最近一期每股股利; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("dividend"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the four inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "stockValuation", input: ma31Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-31", '"status"', '"claims"', '"result"', '"shareValue"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["sv.stale"]);
    type(input(name), ma31Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-31 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma31Contrasts.zeroGrowth.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["sv.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: the key changes for g 5 → 5.001 (now invalid) but not for 5.0, 05 or 0 → −0", () => {
    expect(keyOf(withMa31({ growthRate: "5.001" }))).not.toBe(keyOf(ma31Inputs));
    expect(keyOf(withMa31({ growthRate: "5.0" }))).toBe(keyOf(ma31Inputs));
    expect(keyOf(withMa31({ growthRate: "05" }))).toBe(keyOf(ma31Inputs));
    expect(keyOf(withMa31({ growthRate: "-0" }))).toBe(keyOf(withMa31({ growthRate: "0" })));
  });

  it.each(["5.0", "05"])("a′: g 5 → %s is the same valid rate: not stale", async (growthRate) => {
    await answered();
    type(input("growthRate"), growthRate);
    expect(stale()).toBe("");
    expect(valuation()).toHaveLength(4);
  });

  it("a′: g 5 → 5.001 is invalid: the panel closes, result hidden", async () => {
    await answered();
    fractionalGrowth();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("growthRate")).toBe(zh["sv.issue.invalid"]);
    expect(valuation()).toEqual([]);
    expect(explain().title).toBe(fixReason("growthRate"));
  });

  it("a′: g 0 → -0 is the same valid value: not stale", async () => {
    await answered(noGrowth);
    type(input("growthRate"), "-0");
    expect(stale()).toBe("");
    expect(amount(1)).toBe("20.00");
  });

  it("legal edit, case a: g 0 turns constant growth into zero growth, not worth buying", async () => {
    await answered();
    expect(claims()[0]).toContain("按固定增长模型");
    noGrowth();
    expect(stale()).toBe(zh["sv.stale"]);
    expect(amount(1)).toBe("20.00");
    expect(claims()[0]).toContain("按零增长模型");
    expect(claims()[1]).toContain("不值得购买");
  });

  it("legal edit, case b: P 42 makes buying no different", async () => {
    await answered();
    expect(claims()[1]).toContain("值得购买");
    priceAtValue();
    expect(stale()).toBe(zh["sv.stale"]);
    expect(amount(3)).toBe("0.00");
    expect(claims()[1]).toContain("买与不买无差别");
  });

  it("n4: g 10 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    within(panel() as HTMLElement)
      .getByRole("button", { name: interpretLabels.zh.collapse })
      .focus();
    growthAtReturn();
    expect(rules()).toEqual([zh["sv.rule.growth_not_below_return"]]);
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["sv.outOfScope"]);
    mendGrowth();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing D0 closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("dividend").focus();
    clearDividend();
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("dividend"));
    expectReblocked(missingReason("dividend"));
    mendDividend();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when D0 is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    within(panel() as HTMLElement)
      .getByRole("button", { name: interpretLabels.zh.collapse })
      .focus();
    clearDividend();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“最近一期每股股利”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("dividend"));
  });

  it("loaded path: after an answer, D0 cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearDividend();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("dividend"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
