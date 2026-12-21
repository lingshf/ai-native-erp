// FAMA-77 (D1311): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the eight fields,
// loading MA-34 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s cases, the two legal edits (case a, then case c), the whole-set
// rule (x) with the panel open, async row i: clearing L (`required`) with the panel open, closed
// by a click and by Esc, focus back on ✦ and the reason naming 每年年末租金, and the loaded path
// of A → B → A.
import type { LeaseOrBuyField, LeaseOrBuyInput } from "@erp/core/contracts/lease-or-buy";
import { ma34Contrasts, ma34Inputs, withMa34 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessKey, fieldCodes } from "../src/lease-or-buy/lease-or-buy-form.ts";
import { leaseOrBuyZh as zh } from "../src/lease-or-buy/lease-or-buy-labels.ts";
import {
  claims,
  clearRent,
  collapse,
  expectReblocked,
  explain,
  figures,
  fill,
  fixReason,
  fractionalTax,
  gainLowerRent,
  higherRent,
  input,
  issueOf,
  leasePastLife,
  mendLease,
  mendRent,
  missingReason,
  open,
  openAndSend,
  panel,
  press,
  rules,
  sampleButton,
  sampleFigures,
  sentBodies,
  stale,
  switchCompany,
  type,
  usable,
  value,
} from "./lease-or-buy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-34 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-34");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** The open panel's collapse button. */
const collapseButton = () =>
  within(panel() as HTMLElement).getByRole("button", { name: interpretLabels.zh.collapse });

/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** The business key of company A with `input`. */
const keyOf = (input: LeaseOrBuyInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [LeaseOrBuyField, string][] = [
  ["purchaseCost", "1200000.01"],
  ["taxLife", "9"],
  ["leaseTerm", "5"],
  ["annualRent", "230000.01"],
  ["residualProceeds", "200000.01"],
  ["taxRate", "25.01"],
  ["borrowingRate", "8.01"],
  ["residualRate", "12.01"],
];

describe("FAMA-77 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-34");
    const head = screen.getByRole("heading", { name: zh["lb.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("lb-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读租赁或购买决策");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 设备购置成本; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("purchaseCost"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the eight inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "leaseOrBuy", input: ma34Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-34", '"status"', '"claims"', '"result"', '"netCostOfBuying"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, changed) => {
    await answered();
    type(input(name), changed);
    expect(stale()).toBe(zh["lb.stale"]);
    type(input(name), ma34Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-34 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma34Contrasts.higherRent.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["lb.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-77 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for t 25 → 25.001 (now invalid) but not for 25.0, 025 or T 08", () => {
    const t25 = keyOf(withMa34({ taxRate: "25" }));
    expect(keyOf(withMa34({ taxRate: "25.001" }))).not.toBe(t25);
    expect(keyOf(withMa34({ taxRate: "25.0" }))).toBe(t25);
    expect(keyOf(withMa34({ taxRate: "025" }))).toBe(t25);
    expect(keyOf(withMa34({ taxLife: "08" }))).toBe(keyOf(ma34Inputs));
  });

  it.each([
    ["t 25 → 25.0", "taxRate", "25", "25.0"],
    ["t 25 → 025", "taxRate", "25", "025"],
    ["T 8 → 08", "taxLife", "8", "08"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, from, to) => {
    await answered(() => type(input(name), from));
    type(input(name), to);
    expect(stale()).toBe("");
    expect(figures()).toEqual(sampleFigures);
  });

  it("a′: t 25 → 25.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("taxRate"), "25"));
    fractionalTax();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("taxRate")).toBe(zh["lb.issue.invalid"]);
    expect(figures()).toEqual([]);
    expect(explain().title).toBe(fixReason("taxRate"));
  });

  it("legal edits: L 245000 (a) is not better; then R 400000 and L 220000 (c) is better, the gain taxed", async () => {
    await answered();
    higherRent();
    expect(stale()).toBe(zh["lb.stale"]);
    expect(value(14)).toBe("−1,937.63");
    expect(claims()[0]).toContain("租赁不比购买划算");
    gainLowerRent();
    expect(stale()).toBe(zh["lb.stale"]);
    expect(value(14)).toBe("14,271.75");
    expect(claims()[0]).toContain("租赁更划算");
    expect(claims()[1]).toBe(
      "期末残值变现 400,000.00 高于账面价值 300,000.00，利得 100,000.00 要交所得税 25,000.00，税后残值现金流 375,000.00。",
    );
  });
});

describe("FAMA-77 ✦ state table: rule break, cleared L and the loaded path", () => {
  it("x: n 9 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    collapseButton().focus();
    leasePastLife();
    expect(rules()).toEqual([zh["lb.rule.lease_exceeds_tax_life"]]);
    expect(figures()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["lb.outOfScope"]);
    mendLease();
    expect(usable()).toBe(true);
  });

  it("i, click: L cleared with the panel open; a click on ✦ closes it, focus on ✦, blocked for 每年年末租金", async () => {
    await answered();
    explain().focus();
    clearRent();
    expect(figures()).toEqual([]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“每年年末租金”，填完全部输入即显示结果。");
    expectReblocked(missingReason("annualRent"));
    mendRent();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: L cleared with focus in the panel; Esc leaves it closed, focus on ✦, blocked for 每年年末租金", async () => {
    await answered();
    collapseButton().focus();
    clearRent();
    fireEvent.keyDown(document.activeElement ?? explain(), { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(missingReason("annualRent"));
    expectNoReopen();
    expectReblocked(missingReason("annualRent"));
  });

  it("loaded path: after an answer, L cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearRent();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(figures()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("annualRent"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
