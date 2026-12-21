// FAMA-78 (D1312): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the five
// fields, loading MA-35 — while nothing else does (the business key: the company and each field's
// validity and normalised value). Also a′'s cases, the two legal edits (case a, then case b), the
// whole-set rule (x) with the panel open, async row i: clearing K (`required`) closes an open
// panel by itself (D1273 ②, as MA-32) and the reason names 执行价格, and the loaded path of A → B → A.
import type {
  OptionValuationField,
  OptionValuationInput,
} from "@erp/core/contracts/option-valuation";
import { ma35Contrasts, ma35Inputs, withMa35 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessKey, fieldCodes } from "../src/option-valuation/option-valuation-form.ts";
import { optionValuationZh as zh } from "../src/option-valuation/option-valuation-labels.ts";
import {
  claims,
  clearStrike,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalRate,
  input,
  issueOf,
  mendRate,
  mendStrike,
  missingReason,
  noInterest,
  open,
  openAndSend,
  panel,
  press,
  rateAtUpMove,
  rules,
  sampleButton,
  sentBodies,
  stale,
  strikeInTheMoney,
  switchCompany,
  type,
  usable,
  valuation,
  valueAt,
} from "./option-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-35 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-35");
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
const keyOf = (input: OptionValuationInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [OptionValuationField, string][] = [
  ["stockPrice", "60.01"],
  ["upMove", "25.01"],
  ["downMove", "20.01"],
  ["strikePrice", "62.01"],
  ["riskFreeRate", "3.01"],
];

describe("FAMA-78 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-35");
    const head = screen.getByRole("heading", { name: zh["ov.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("ov-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读期权价值评估");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 股票现价; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("stockPrice"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-35");
    expect(explain().title).toBe("");
    rateAtUpMove();
    expectReblocked(zh["ov.outOfScope"]);
    type(input("strikePrice"), "62%");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("strikePrice"));
    clearStrike();
    expectReblocked(missingReason("strikePrice"));
    mendStrike();
    expectReblocked(zh["ov.outOfScope"]);
    mendRate();
    expect(usable()).toBe(true);
  });

  it("sends exactly the five inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "optionValuation", input: ma35Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-35", '"status"', '"claims"', '"result"', '"callValue"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["ov.stale"]);
    type(input(name), ma35Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-35 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma35Contrasts.inTheMoney.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["ov.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-78 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for r 3 → 3.001 (now invalid) but not for 3.0, 03 or 3.00", () => {
    const r3 = keyOf(withMa35({ riskFreeRate: "3" }));
    expect(keyOf(withMa35({ riskFreeRate: "3.001" }))).not.toBe(r3);
    expect(keyOf(withMa35({ riskFreeRate: "3.0" }))).toBe(r3);
    expect(keyOf(withMa35({ riskFreeRate: "03" }))).toBe(r3);
    expect(keyOf(ma35Inputs)).toBe(r3);
  });

  it.each([
    ["r 3 → 3.0", "3.0"],
    ["r 3 → 03", "03"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, to) => {
    await answered(mendRate);
    type(input("riskFreeRate"), to);
    expect(stale()).toBe("");
    expect(valuation()).toHaveLength(11);
  });

  it("a′: r 3 → 3.001 is invalid: the panel closes, result hidden", async () => {
    await answered(mendRate);
    fractionalRate();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("riskFreeRate")).toBe(zh["ov.issue.invalid"]);
    expect(valuation()).toEqual([]);
    expect(explain().title).toBe(fixReason("riskFreeRate"));
  });

  it("legal edits: K 40 (a) turns the moneyness claim; then r 0 (b) leaves no time value", async () => {
    await answered();
    expect(claims()[0]).toBe(
      "现价 60.00 不高于执行价格 62.00，看涨期权不处于实值，内在价值 0.00。",
    );
    strikeInTheMoney();
    expect(stale()).toBe(zh["ov.stale"]);
    expect(valueAt(6)).toBe("21.17");
    expect(claims()[0]).toBe("现价 60.00 高于执行价格 40.00，看涨期权处于实值，内在价值 20.00。");
    expect(claims()[1]).toBe("看涨期权价值 21.17 高于内在价值，时间价值 1.17。");
    noInterest();
    expect(stale()).toBe(zh["ov.stale"]);
    expect(valueAt(6)).toBe("20.00");
    expect(valueAt(10)).toBe("0.00");
    expect(claims()[0]).toBe("现价 60.00 高于执行价格 40.00，看涨期权处于实值，内在价值 20.00。");
    expect(claims()[1]).toBe("看涨期权价值 20.00 不高于内在价值，没有时间价值。");
  });
});

describe("FAMA-78 ✦ state table: rule break, cleared K and the loaded path", () => {
  it("x: r 25 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    rateAtUpMove();
    expect(rules()).toEqual([zh["ov.rule.rate_not_below_up_move"]]);
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["ov.outOfScope"]);
    mendRate();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing K closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("strikePrice").focus();
    clearStrike();
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("strikePrice"));
    expectReblocked(missingReason("strikePrice"));
    mendStrike();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when K is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearStrike();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“执行价格”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("strikePrice"));
  });

  it("loaded path: after an answer, K cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearStrike();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("strikePrice"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
