// FAMA-70 (D1278): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the seven fields,
// loading MA-29 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s three cases, the three legal edits (cases a, c and n4), async
// row i: clearing S0 (`required`) closes an open panel by itself (D1273 ②, which supersedes the
// task's "still closes by click and by Esc" wording), and the loaded path of A → B → A.
import type { FundingNeedForecastField } from "@erp/core/contracts/funding-need-forecast";
import { ma29Contrasts, ma29Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fundingNeedForecastZh as zh } from "../src/funding-need-forecast/funding-need-forecast-labels.ts";
import {
  amount,
  claims,
  clearSales,
  collapse,
  expectReblocked,
  explain,
  fill,
  forecast,
  higherMargin,
  input,
  issueOf,
  lowerForecast,
  mendSales,
  open,
  openAndSend,
  panel,
  press,
  rules,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  threePlaceAssets,
  tooMuchGrowth,
  type,
  usable,
} from "./funding-need-forecast-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-29 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-29");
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

/** Each field with another valid value: the answer becomes stale. */
const changes: [FundingNeedForecastField, string][] = [
  ["baseSales", "10000000.01"],
  ["forecastSales", "12000000.01"],
  ["operatingAssets", "6000000.01"],
  ["operatingLiabilities", "2000000.01"],
  ["netProfitMargin", "5.01"],
  ["payoutRatio", "40.01"],
  ["financialAssets", "100000.01"],
];

describe("FAMA-70 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-29");
    const head = screen.getByRole("heading", { name: zh["fnf.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读资金需要量预测");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["fnf.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the seven inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "fundingNeedForecast", input: ma29Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-29", '"status"', '"claims"', '"result"', '"salesChange"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["fnf.stale"]);
    type(input(name), ma29Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-29 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma29Contrasts.surplus.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["fnf.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: A0 6000000 → 6000000.0 and 06000000 are the same valid value: not stale", async () => {
    await answered(() => type(input("operatingAssets"), "6000000"));
    type(input("operatingAssets"), "6000000.0");
    expect(stale()).toBe("");
    type(input("operatingAssets"), "06000000");
    expect(stale()).toBe("");
    expect(forecast()).toHaveLength(7);
  });

  it("a′: A0 6000000 → 6000000.001 is the same number but invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("operatingAssets"), "6000000"));
    threePlaceAssets();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("operatingAssets")).toBe(zh["fnf.issue.invalid"]);
    expect(forecast()).toEqual([]);
    expect(explain().title).toBe(zh["fnf.fixFields"]);
  });

  it("a′: F 0 → -0 is the same valid value: not stale", async () => {
    await answered(() => type(input("financialAssets"), "0"));
    type(input("financialAssets"), "-0");
    expect(stale()).toBe("");
    expect(amount(4)).toBe("0.00");
  });

  it("legal edits, cases a then c: a financing surplus, then falling sales", async () => {
    await answered();
    higherMargin();
    expect(stale()).toBe(zh["fnf.stale"]);
    expect(amount(6)).toBe("−20,000.00");
    expect(claims()[1]).toContain("资金剩余");
    lowerForecast();
    expect(amount(0)).toBe("−1,000,000.00");
    expect(claims()[0]).toContain("减少");
  });

  it("legal edit n4: S1 20000000.01 shows only the rule; ✦ closes and is out of scope", async () => {
    await answered();
    tooMuchGrowth();
    expect(forecast()).toEqual([]);
    expect(claims()).toEqual([]);
    expect(rules()).toEqual([zh["fnf.rule.growth_too_large"]]);
    expect(document.querySelector(".fnf-results-body")).toBeNull();
    expect(panel()).toBeNull();
    expectReblocked(zh["fnf.outOfScope"]);
  });

  it("i, click: clearing S0 closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("baseSales").focus();
    clearSales();
    expect(forecast()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("baseSales"));
    expectReblocked(zh["fnf.incomplete"]);
    mendSales();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when S0 is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    const shownPanel = panel();
    expect(shownPanel).toBeTruthy();
    within(shownPanel as HTMLElement)
      .getByRole("button", { name: interpretLabels.zh.collapse })
      .focus();
    clearSales();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["fnf.incomplete"]);
    expectNoReopen();
    expectReblocked(zh["fnf.incomplete"]);
  });

  it("loaded path: after an answer, S0 cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearSales();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(forecast()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(zh["fnf.incomplete"]);
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
