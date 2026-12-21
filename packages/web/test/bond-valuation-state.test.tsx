// FAMA-71 (D1285): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the five fields,
// loading MA-30 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s three cases, the two legal edits (cases a and c), async row i:
// clearing M (`required`) closes an open panel by itself (D1273 ②, which supersedes the task's
// "still closes by click and by Esc" wording) and the reason names 面值, and the loaded path of
// A → B → A.
import type { BondValuationField, BondValuationInput } from "@erp/core/contracts/bond-valuation";
import { ma30Contrasts, ma30Inputs, withMa30 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessKey, fieldCodes } from "../src/bond-valuation/bond-valuation-form.ts";
import { bondValuationZh as zh } from "../src/bond-valuation/bond-valuation-labels.ts";
import {
  amount,
  claims,
  clearFace,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalYears,
  input,
  issueOf,
  mendFace,
  missingReason,
  open,
  openAndSend,
  panel,
  parRate,
  press,
  priceAtValue,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  type,
  usable,
  valuation,
} from "./bond-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-30 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-30");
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
const keyOf = (input: BondValuationInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [BondValuationField, string][] = [
  ["faceValue", "1000.01"],
  ["couponRate", "8.01"],
  ["discountRate", "10.01"],
  ["years", "6"],
  ["price", "920.01"],
];

describe("FAMA-71 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-30");
    const head = screen.getByRole("heading", { name: zh["bv.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读债券价值评估");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 面值; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("faceValue"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the five inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "bondValuation", input: ma30Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-30", '"status"', '"claims"', '"result"', '"bondValue"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["bv.stale"]);
    type(input(name), ma30Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-30 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma30Contrasts.par.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["bv.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: the key changes for n 5 → 5.0 (now invalid) but not for n 05 or r 0 → −0", () => {
    expect(keyOf(withMa30({ years: "5.0" }))).not.toBe(keyOf(ma30Inputs));
    expect(keyOf(withMa30({ years: "05" }))).toBe(keyOf(ma30Inputs));
    const noDiscount = ma30Contrasts.noDiscount.inputs;
    expect(keyOf({ ...noDiscount, discountRate: "-0" })).toBe(keyOf(noDiscount));
  });

  it("a′: n 5 → 05 is the same valid term: not stale", async () => {
    await answered();
    type(input("years"), "05");
    expect(stale()).toBe("");
    expect(valuation()).toHaveLength(6);
  });

  it("a′: n 5 → 5.0 is the same number but invalid: the panel closes, result hidden", async () => {
    await answered();
    fractionalYears();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("years")).toBe(zh["bv.issue.years"]);
    expect(valuation()).toEqual([]);
    expect(explain().title).toBe(fixReason("years"));
  });

  it("a′: r 0 → -0 is the same valid value: not stale", async () => {
    await answered(() => fill(ma30Contrasts.noDiscount.inputs));
    type(input("discountRate"), "-0");
    expect(stale()).toBe("");
    expect(amount(3)).toBe("1,400.00");
  });

  it("legal edit, case a: r 8 turns the discount into par", async () => {
    await answered();
    expect(claims()[0]).toContain("按折价估值");
    parRate();
    expect(stale()).toBe(zh["bv.stale"]);
    expect(amount(3)).toBe("1,000.00");
    expect(claims()[0]).toContain("按平价估值");
  });

  it("legal edit, case c: P 924.18 makes buying no different", async () => {
    await answered();
    expect(claims()[1]).toContain("值得购买");
    priceAtValue();
    expect(stale()).toBe(zh["bv.stale"]);
    expect(amount(5)).toBe("0.00");
    expect(claims()[1]).toContain("买与不买无差别");
  });

  it("i, click: clearing M closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("faceValue").focus();
    clearFace();
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("faceValue"));
    expectReblocked(missingReason("faceValue"));
    mendFace();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when M is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    const shownPanel = panel();
    expect(shownPanel).toBeTruthy();
    within(shownPanel as HTMLElement)
      .getByRole("button", { name: interpretLabels.zh.collapse })
      .focus();
    clearFace();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“面值”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("faceValue"));
  });

  it("loaded path: after an answer, M cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearFace();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("faceValue"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
