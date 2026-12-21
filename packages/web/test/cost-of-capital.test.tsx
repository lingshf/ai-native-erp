// FAMA-56 (D1195): the cost of capital page — MA-23's deep link with its estimates table and
// summary, what the page discloses, the field rules (case n) with no stale result, the shown
// weights adding to 100.00% (cases f, k), the Tab order, "载入教学样例 MA-23" by keyboard and the English
// page. Rules 24 and 26 do not apply: the page has a fixed set of fields and no rows to add or
// remove. The claim notes are in -claims, the ✦ state table in -state and the async events in
// -races and -loading.
import {
  type CostOfCapitalField,
  costOfCapitalPrinciple,
} from "@erp/core/contracts/cost-of-capital";
import { ma23Contrasts, ma23FieldErrors, ma23Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { costOfCapitalEn as en } from "../src/cost-of-capital/cost-of-capital-labels-en.ts";
import { costOfCapitalZh as zh } from "../src/cost-of-capital/cost-of-capital-labels.ts";
import {
  estimates,
  explain,
  field,
  fill,
  issueOf,
  open,
  press,
  rangeIssue,
  shown,
  summaryOf,
  type Text,
  tab,
  type,
} from "./cost-of-capital-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["coc.fixFields"]) {
  expect(estimates()).toEqual([]);
  expect(document.querySelector(".coc-summary")).toBeNull();
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

const AMOUNT_MAX = "99999999999.99";
/** What the page says for each of case n's codes; `required` is never marked, only incomplete. */
const issueWords: Record<string, string | undefined> = {
  "marketReturn below_risk_free": zh["coc.issue.belowRiskFree"],
  "beta out_of_range": rangeIssue("0.00", "5.00"),
  "taxRate out_of_range": rangeIssue("0.00", "50.00"),
  "debtRate invalid": zh["coc.issue.invalid"],
  "equityValue out_of_range": rangeIssue("0.01", AMOUNT_MAX),
  "growth out_of_range": rangeIssue("0.00", "20.00"),
  "dividend out_of_range": rangeIssue("0.01", "9999.99"),
};
const tabOrder = Object.keys(ma23Inputs) as CostOfCapitalField[];
const weights = () => [summaryOf(zh["coc.debtWeight"]), summaryOf(zh["coc.equityWeight"])];

describe("FAMA-56 cost of capital page", () => {
  it("opens MA-23 from ?sample=MA-23: CAPM 10.20% and 7.92%, DDM 11.00% and 8.40%", async () => {
    await open("?sample=MA-23");
    expect(estimates()).toEqual([
      [zh["coc.capmRow"], "10.20%", "7.92%"],
      [zh["coc.ddmRow"], "11.00%", "8.40%"],
    ]);
    const summary = ["afterTaxDebt", "debtWeight", "equityWeight", "taxShield"] as const;
    expect(summary.map((key) => summaryOf(zh[`coc.${key}`]))).toEqual([
      "4.50%",
      "40.00%",
      "60.00%",
      "0.60",
    ]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/cost-of-capital"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-23", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.costOfCapital;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["coc.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["coc.privacy"])).toBeTruthy();
  });

  it.each(ma23FieldErrors.filter(({ issues }) => issueWords[issues[0] ?? ""]))(
    "n: $issues is marked in red under its field; no result",
    async ({ change, issues }) => {
      await open("?sample=MA-23");
      for (const [name, value] of Object.entries(change))
        type(field(name as CostOfCapitalField), value);
      const [issue = ""] = issues;
      const name = issue.split(" ")[0] as CostOfCapitalField;
      expect(issueOf(name)).toBe(issueWords[issue]);
      expect(field(name).getAttribute("aria-invalid")).toBe("true");
      expect(field(name).closest(".coc-field")?.querySelector("[role='alert']")).toBeTruthy();
      expectNoResult();
    },
  );

  it("n: P0 blank is not marked; it keeps the result hidden as an incomplete input", async () => {
    await open("?sample=MA-23");
    type(field("price"), "  ");
    expect(issueOf("price")).toBeUndefined();
    expectNoResult(zh["coc.incomplete"]);
  });

  it("n: Rm is not judged against an empty Rf", async () => {
    await open("?sample=MA-23");
    type(field("riskFree"), "");
    type(field("marketReturn"), "2.00");
    expect(issueOf("marketReturn")).toBeUndefined();
    expectNoResult(zh["coc.incomplete"]);
  });

  it("changing Rf re-judges Rm: Rf 10.00 marks Rm 9.00, Rf 9.00 clears it", async () => {
    await open("?sample=MA-23");
    type(field("riskFree"), "10.00");
    expect(issueOf("marketReturn")).toBe(zh["coc.issue.belowRiskFree"]);
    expectNoResult();
    type(field("riskFree"), "9.00");
    expect(issueOf("marketReturn")).toBeUndefined();
    expect(estimates()[0]).toEqual([zh["coc.capmRow"], "9.00%", "7.20%"]);
  });

  it.each([
    ["f", ma23Contrasts.thirds, ["33.33%", "66.67%"]],
    ["k", ma23Contrasts.allDebt, ["100.00%", "0.00%"]],
  ] as const)(
    "%s: the shown equity weight is 100.00 − the shown debt weight",
    async (_case, contrast, shownWeights) => {
      await open();
      fill(contrast.inputs);
      expect(weights()).toEqual(shownWeights);
    },
  );

  it("Tab goes Rf, β, Rm, D1, P0, g, rd, T, D, E, then 载入教学样例 MA-23", async () => {
    await open("?sample=MA-23");
    field("riskFree").focus();
    for (const next of tabOrder.slice(1)) expect(tab()).toBe(field(next));
    expect(tab()).toBe(screen.getByRole("button", { name: zh["coc.sample"] }));
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(tabOrder.map((name) => field(name).value)).toEqual(tabOrder.map(() => ""));
    expect(tabOrder.map(issueOf)).toEqual(tabOrder.map(() => undefined));
    expectNoResult(zh["coc.incomplete"]);
  });

  it("Enter on 载入教学样例 MA-23 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["coc.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(tabOrder.map((name) => field(name).value)).toEqual(
      tabOrder.map((name) => ma23Inputs[name]),
    );
    expect(estimates()).toHaveLength(2);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-23", [], en);
    expect(screen.getByRole("heading", { name: en["coc.results"], level: 3 })).toBeTruthy();
    expect(estimates()[1]).toEqual([en["coc.ddmRow"], "11.00%", "8.40%"]);
    expect(summaryOf(en["coc.taxShield"])).toBe("0.60");
    expect(shown()).toContain(costOfCapitalPrinciple("en"));
    expect(explain(en).getAttribute("aria-label")).toBe(
      "Interpret the weighted average cost of capital",
    );
  });
});
