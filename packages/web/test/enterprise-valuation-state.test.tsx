// FAMA-73 (D1299): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the six fields,
// loading MA-32 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s cases, the two legal edits (case a, then case c), the whole-set
// rule (n4) with the panel open, async row i: clearing ND (`required`) closes an open panel by
// itself (D1273 ②, as MA-31) and the reason names 净债务, and the loaded path of A → B → A.
import type {
  EnterpriseValuationField,
  EnterpriseValuationInput,
} from "@erp/core/contracts/enterprise-valuation";
import { ma32Contrasts, ma32Inputs, withMa32 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessKey, fieldCodes } from "../src/enterprise-valuation/enterprise-valuation-form.ts";
import { enterpriseValuationZh as zh } from "../src/enterprise-valuation/enterprise-valuation-labels.ts";
import {
  amount,
  claims,
  clearNetDebt,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalWacc,
  growthAtWacc,
  highWacc,
  input,
  issueOf,
  mendGrowth,
  mendNetDebt,
  missingReason,
  netAssets,
  open,
  openAndSend,
  panel,
  press,
  rules,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  type,
  usable,
  valuation,
} from "./enterprise-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-32 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-32");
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
const keyOf = (input: EnterpriseValuationInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [EnterpriseValuationField, string][] = [
  ["fcf1", "600.01"],
  ["fcf2", "700.01"],
  ["fcf3", "800.01"],
  ["wacc", "10.01"],
  ["growthRate", "5.01"],
  ["netDebt", "3000.01"],
];

const terminalSaysDominant = () => claims()[0]?.includes("企业价值主要来自预测期以后");
const equityNotPositive = () => claims()[1]?.includes("不大于零");

describe("FAMA-73 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-32");
    const head = screen.getByRole("heading", { name: zh["ev.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读企业价值评估");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 第 1 年实体现金流量; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("fcf1"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the six inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "enterpriseValuation", input: ma32Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-32", '"status"', '"claims"', '"result"', '"entityValue"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["ev.stale"]);
    type(input(name), ma32Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-32 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma32Contrasts.highWacc.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["ev.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-73 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for w 10 → 10.001 (now invalid) but not for 10.0, 010, ND 0 → −0 or F1 600.00", () => {
    const w10 = keyOf(withMa32({ wacc: "10" }));
    expect(keyOf(withMa32({ wacc: "10.001" }))).not.toBe(w10);
    expect(keyOf(withMa32({ wacc: "10.0" }))).toBe(w10);
    expect(keyOf(withMa32({ wacc: "010" }))).toBe(w10);
    expect(keyOf(withMa32({ netDebt: "-0" }))).toBe(keyOf(withMa32({ netDebt: "0" })));
    expect(keyOf(withMa32({ fcf1: "600.00" }))).toBe(keyOf(withMa32({ fcf1: "600" })));
  });

  it.each(["10.0", "010"])("a′: w 10 → %s is the same valid rate: not stale", async (wacc) => {
    await answered(() => type(input("wacc"), "10"));
    type(input("wacc"), wacc);
    expect(stale()).toBe("");
    expect(valuation()).toHaveLength(9);
  });

  it("a′: w 10 → 10.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("wacc"), "10"));
    fractionalWacc();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("wacc")).toBe(zh["ev.issue.invalid"]);
    expect(valuation()).toEqual([]);
    expect(explain().title).toBe(fixReason("wacc"));
  });

  it.each([
    ["ND 0 → -0", "netDebt", "0", "-0"],
    ["F1 600 → 600.00", "fcf1", "600", "600.00"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, from, to) => {
    await answered(() => type(input(name), from));
    type(input(name), to);
    expect(stale()).toBe("");
    expect(valuation()).toHaveLength(9);
  });

  it("legal edits: w 30 and g 0 (a) turn both claims; then ND −500 (c) makes the equity positive", async () => {
    await answered();
    expect(terminalSaysDominant()).toBe(true);
    expect(equityNotPositive()).toBe(false);
    highWacc();
    expect(stale()).toBe(zh["ev.stale"]);
    expect(amount(6)).toBe("2,453.65");
    expect(terminalSaysDominant()).toBe(false);
    expect(claims()[0]).toContain("企业价值主要不是来自预测期以后");
    expect(equityNotPositive()).toBe(true);
    netAssets();
    expect(stale()).toBe(zh["ev.stale"]);
    expect(amount(8)).toBe("2,953.65");
    expect(claims()[1]).toBe("企业实体价值 2,453.65 减去净债务 −500.00，股权价值为 2,953.65。");
  });
});

describe("FAMA-73 ✦ state table: rule break, cleared ND and the loaded path", () => {
  it("n4: g 10 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    growthAtWacc();
    expect(rules()).toEqual([zh["ev.rule.growth_not_below_wacc"]]);
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["ev.outOfScope"]);
    mendGrowth();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing ND closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("netDebt").focus();
    clearNetDebt();
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("netDebt"));
    expectReblocked(missingReason("netDebt"));
    mendNetDebt();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when ND is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearNetDebt();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“净债务”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("netDebt"));
  });

  it("loaded path: after an answer, ND cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearNetDebt();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("netDebt"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
