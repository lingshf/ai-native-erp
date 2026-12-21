// FAMA-61 (D1233): the optimal cash balance page — MA-26's deep link with its formula line and
// cost table, what the page discloses, the field rules (n1–n3) with no stale result, the Tab order,
// "载入教学样例 MA-26" by keyboard and the English page. Rules 24 and 26 do not apply: the page has
// a fixed set of fields and no rows to add or remove. The claims are in -claims, the ✦ state table
// in -state and the async events in -races and -loading.
import { optimalCashBalancePrinciple } from "@erp/core/contracts/optimal-cash-balance";
import { ma26FieldErrors, ma26Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { optimalCashBalanceEn as en } from "../src/optimal-cash-balance/optimal-cash-balance-labels-en.ts";
import { optimalCashBalanceZh as zh } from "../src/optimal-cash-balance/optimal-cash-balance-labels.ts";
import {
  explain,
  field,
  figures,
  fill,
  formula,
  issueOf,
  open,
  press,
  rangeIssue,
  shown,
  type Text,
  tab,
} from "./optimal-cash-balance-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["ocb.fixFields"]) {
  expect(figures()).toEqual([]);
  expect(formula()).toBeUndefined();
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

const AMOUNT_MAX = "99999999999.99";
/** What the page says for each code a case raises; `required` is never marked, only incomplete. */
const issueWords: Record<string, string> = {
  "cashRequirement invalid": zh["ocb.issue.invalid"],
  "cashRequirement out_of_range": rangeIssue("0.01", AMOUNT_MAX),
  "conversionCost invalid": zh["ocb.issue.invalid"],
  "conversionCost out_of_range": rangeIssue("0.01", "99999999.99"),
  "opportunityRate invalid": zh["ocb.issue.invalid"],
  "opportunityRate out_of_range": rangeIssue("0.01", "100.00"),
  "currentBalance out_of_range": rangeIssue("0.01", AMOUNT_MAX),
};
const tabOrder = Object.keys(ma26Inputs) as (keyof typeof ma26Inputs)[];
const sampleRows = [
  [zh["ocb.balanceRow"], "60,000.00", "100,000.00"],
  [zh["ocb.opportunityCostRow"], "1,800.00", "3,000.00"],
  [zh["ocb.transactionCostRow"], "1,800.00", "1,080.00"],
  [zh["ocb.totalCostRow"], "3,600.00", "4,080.00"],
  [zh["ocb.conversionsRow"], "6.00", "3.60"],
];

describe("FAMA-61 optimal cash balance page", () => {
  it("opens MA-26 from ?sample=MA-26: C* 60,000.00, totals 3,600.00 and 4,080.00", async () => {
    await open("?sample=MA-26");
    expect(formula()).toBe("C* = √(2TF/K) ≈ 60,000.00");
    expect(figures()).toEqual(sampleRows);
    expect(document.querySelector(".ocb-table caption")?.textContent).toBe(zh["ocb.costs"]);
    expect(document.querySelector(".ocb-total th")?.textContent).toBe(zh["ocb.totalCostRow"]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/optimal-cash-balance"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-26", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.optimalCashBalance;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ocb.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["ocb.privacy"])).toBeTruthy();
  });

  it.each(ma26FieldErrors.filter(({ issues }) => issues.length > 0))(
    "n: $issues are marked under their fields; no result",
    async ({ change, issues }) => {
      await open("?sample=MA-26");
      fill(change);
      const marked = issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const key = (issue.split(" ")[0] ?? "") as keyof typeof ma26Inputs;
        expect(issueOf(key)).toBe(issueWords[issue]);
        expect(field(key).closest(".ocb-field")?.querySelector("[role='alert']")).toBeTruthy();
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      expectNoResult(marked.length > 0 ? zh["ocb.fixFields"] : zh["ocb.incomplete"]);
    },
  );

  it("Tab goes T, F, K, C0, then 载入教学样例 MA-26", async () => {
    await open("?sample=MA-26");
    field("cashRequirement").focus();
    for (const next of tabOrder.slice(1)) expect(tab()).toBe(field(next));
    expect(tab()).toBe(screen.getByRole("button", { name: zh["ocb.sample"] }));
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(tabOrder.map((key) => field(key).value)).toEqual(tabOrder.map(() => ""));
    expect(tabOrder.map(issueOf)).toEqual(tabOrder.map(() => undefined));
    expectNoResult(zh["ocb.incomplete"]);
  });

  it("Enter on 载入教学样例 MA-26 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["ocb.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(tabOrder.map((key) => field(key).value)).toEqual(Object.values(ma26Inputs));
    expect(figures()).toEqual(sampleRows);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-26", [], en);
    expect(screen.getByRole("heading", { name: en["ocb.results"], level: 3 })).toBeTruthy();
    expect(figures()[3]).toEqual([en["ocb.totalCostRow"], "3,600.00", "4,080.00"]);
    expect(shown()).toContain(optimalCashBalancePrinciple("en"));
    expect(explain(en).textContent).toContain("✦");
  });
});
