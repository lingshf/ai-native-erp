// FAMA-60 (D1232): the credit policy page — MA-25's deep link with its comparison table, what the
// page discloses, the field rules (n1–n3 and the cross-field rule) with no stale result, the Tab
// order, "载入教学样例 MA-25" by keyboard and the English page. Rules 24 and 26 do not apply: the
// page has a fixed set of fields and no rows to add or remove. The claims are in -claims, the ✦
// state table in -state and the async events in -races.
import { creditPolicyPrinciple } from "@erp/core/contracts/credit-policy";
import { ma25FieldErrors, ma25Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { creditPolicyEn as en } from "../src/credit-policy/credit-policy-labels-en.ts";
import { creditPolicyZh as zh } from "../src/credit-policy/credit-policy-labels.ts";
import {
  entriesOf,
  explain,
  field,
  figures,
  fill,
  issueOf,
  open,
  press,
  rangeIssue,
  shown,
  type Text,
  tab,
  type,
} from "./credit-policy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["cp.fixFields"]) {
  expect(figures()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

const AMOUNT_MAX = "99999999999.99";
/** What the page says for each code a case raises; `required` is never marked, only incomplete. */
const issueWords: Record<string, string | undefined> = {
  "variableCostRate invalid": zh["cp.issue.invalid"],
  "capitalCostRate out_of_range": rangeIssue("0.00", "50.00"),
  "current.collectionDays invalid": zh["cp.issue.invalid"],
  "current.collectionDays out_of_range": rangeIssue("1", "360"),
  "proposed.collectionDays out_of_range": rangeIssue("1", "360"),
  "proposed.badDebtRate out_of_range": rangeIssue("0.00", "100.00"),
  "current.sales invalid": zh["cp.issue.invalid"],
  "proposed.sales out_of_range": rangeIssue("0.01", AMOUNT_MAX),
  "proposed.discountRate out_of_range": rangeIssue("0.00", "10.00"),
  "current.discountRate out_of_range": rangeIssue("0.00", "10.00"),
  "current.discountShare share_without_discount": zh["cp.issue.shareWithoutDiscount"],
};
const tabOrder = entriesOf(ma25Inputs).map(([key]) => key);
const sampleRows = [
  [zh["cp.contributionRow"], "9,600,000.00", "12,000,000.00", "2,400,000.00"],
  [zh["cp.interestRow"], "144,000.00", "210,000.00", "66,000.00"],
  [zh["cp.badDebtsRow"], "480,000.00", "750,000.00", "270,000.00"],
  [zh["cp.discountCostRow"], "0.00", "300,000.00", "300,000.00"],
  [zh["cp.collectionCostRow"], "200,000.00", "300,000.00", "100,000.00"],
  [zh["cp.resultRow"], "8,776,000.00", "10,440,000.00", "1,664,000.00"],
];

describe("FAMA-60 credit policy page", () => {
  it("opens MA-25 from ?sample=MA-25: 8,776,000.00, 10,440,000.00 and Δ 1,664,000.00", async () => {
    await open("?sample=MA-25");
    expect(figures()).toEqual(sampleRows);
    expect(document.querySelector(".cp-table caption")?.textContent).toBe(zh["cp.comparison"]);
    expect(document.querySelector(".cp-total th")?.textContent).toBe(zh["cp.resultRow"]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/credit-policy"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-25", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.creditPolicy;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["cp.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["cp.privacy"])).toBeTruthy();
  });

  it.each(ma25FieldErrors.filter(({ issues }) => issues.length > 0))(
    "n: $issues are marked under their fields; no result",
    async ({ change, issues }) => {
      await open("?sample=MA-25");
      fill(change);
      const marked = issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const key = issue.split(" ")[0] ?? "";
        expect(issueOf(key)).toBe(issueWords[issue]);
        expect(field(key).closest(".cp-field")?.querySelector("[role='alert']")).toBeTruthy();
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      expectNoResult(marked.length > 0 ? zh["cp.fixFields"] : zh["cp.incomplete"]);
    },
  );

  it("the cross-field rule is re-judged from d or p: d 1 clears it, d 0 brings it back", async () => {
    await open("?sample=MA-25");
    type(field("current.discountShare"), "50");
    expect(issueOf("current.discountShare")).toBe(zh["cp.issue.shareWithoutDiscount"]);
    type(field("current.discountRate"), "1");
    expect(issueOf("current.discountShare")).toBeUndefined();
    expect(figures()).toHaveLength(6);
    type(field("current.discountRate"), "0");
    expect(issueOf("current.discountShare")).toBe(zh["cp.issue.shareWithoutDiscount"]);
    expect(issueOf("current.discountRate")).toBeUndefined();
  });

  it("Tab goes v, k, the current plan's six, the proposed plan's six, then 载入教学样例 MA-25", async () => {
    await open("?sample=MA-25");
    field("variableCostRate").focus();
    for (const next of tabOrder.slice(1)) expect(tab()).toBe(field(next));
    expect(tab()).toBe(screen.getByRole("button", { name: zh["cp.sample"] }));
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(tabOrder.map((key) => field(key).value)).toEqual(tabOrder.map(() => ""));
    expect(tabOrder.map(issueOf)).toEqual(tabOrder.map(() => undefined));
    expectNoResult(zh["cp.incomplete"]);
  });

  it("Enter on 载入教学样例 MA-25 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["cp.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(tabOrder.map((key) => field(key).value)).toEqual(
      entriesOf(ma25Inputs).map(([, value]) => value),
    );
    expect(figures()).toEqual(sampleRows);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-25", [], en);
    expect(screen.getByRole("heading", { name: en["cp.results"], level: 3 })).toBeTruthy();
    expect(figures().at(-1)).toEqual([
      en["cp.resultRow"],
      "8,776,000.00",
      "10,440,000.00",
      "1,664,000.00",
    ]);
    expect(shown()).toContain(creditPolicyPrinciple("en"));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the credit policy decision");
  });
});
