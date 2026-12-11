import {
  type AiInterpretContext,
  aiInterpretLimits,
  type CashBudgetInput,
} from "@erp/core/application";
import {
  ma19Contrasts as cases,
  ma19Limits,
  ma19CashBudget as ma19,
  withMa19,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  cashBudgetContext,
  cashBudgetResult,
  NEVER,
} from "./support/demo-answer-cases-cash-budget.ts";

// FAMA-47 (D1136 ⑤) AC 5: the demo answer quotes the context's own figures in both languages and
// says each sentence of the claim list only when `cashBudgetClaims` allows it; every
// counterexample is checked on the whole answer, both languages, with and without the principles
// (S60 rule 23). The Copilot instruction's side is in http/ai-interpret-ma-s60-cash-budget.test.ts.
const answer = (language: "zh" | "en", input: CashBudgetInput, teaching = false) =>
  demoInterpretAnswer({
    ...cashBudgetContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: CashBudgetInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );
const neverIn = (input: CashBudgetInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).not.toMatch(claim);
};
const alwaysIn = (input: CashBudgetInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).toMatch(claim);
};

// The claim list, one pattern per row, matching both languages' wording.
const BORROWS = /季初借入|borrows \S+ at the start/u;
const REPAYS = /还本 \S+ 元、付息|\S+ principal \+/u;
const ACROSS_LOANS = /多笔借款|more than one loan/u;
const NO_BORROWING = /全年无需借款|Nothing needs to be borrowed/u;
const ALL_REPAID = /借款已全部还清|Every loan is repaid/u;
const OWED = /仍有未还本金|Still owed at year end/u;
describe("demoCashBudget", () => {
  it("case 1 (sample): borrows in quarter 2, repays in 3 and 4, all repaid, in the S60 order", () => {
    const zh = answer("zh", ma19.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("融资前余额低于最低现金余额 40000.00 元：第 2 季（");
    expect(zh).toContain("第 3 季还本 110000.00 元、付息 2200.00 元");
    expect(zh).toContain("第 4 季还本 40000.00 元、付息 1200.00 元");
    expect(zh).toContain("年末现金 111600.00 元");
    const order = ["季初借入", "第 3 季还本", "年末现金"].map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", ma19.inputs)).toContain("borrows 150000.00 at the start");
    for (const claim of [BORROWS, REPAYS, ALL_REPAID]) alwaysIn(ma19.inputs, claim);
    for (const claim of [ACROSS_LOANS, NO_BORROWING, OWED, NEVER]) neverIn(ma19.inputs, claim);
  });

  it("case 3: nothing borrowed, so no borrowing, repayment or repaid claim", () => {
    alwaysIn(cases.noBorrowing.inputs, NO_BORROWING);
    for (const claim of [BORROWS, REPAYS, ALL_REPAID, OWED])
      neverIn(cases.noBorrowing.inputs, claim);
  });

  it("case 4: principal still owed at year end, its accrued interest not taken from cash", () => {
    const { outstanding } = cashBudgetResult(cases.owedAtYearEnd.inputs);
    const zh = answer("zh", cases.owedAtYearEnd.inputs);
    for (const { principal, accruedInterest } of outstanding)
      expect(zh).toContain(`季借款 ${principal} 元（利息 ${accruedInterest} 元）`);
    alwaysIn(cases.owedAtYearEnd.inputs, OWED);
    for (const claim of [ALL_REPAID, ACROSS_LOANS, NEVER])
      neverIn(cases.owedAtYearEnd.inputs, claim);
  });

  it("case 5: one repayment from two loans, earliest first", () => {
    alwaysIn(cases.twoLoans.inputs, ACROSS_LOANS);
    expect(answer("zh", cases.twoLoans.inputs)).toMatch(/（来自第 1、2 季的多笔借款）/u);
    expect(answer("en", cases.twoLoans.inputs)).toContain("(from more than one loan: Q1, Q2)");
    neverIn(cases.twoLoans.inputs, NEVER);
  });

  it("case 6: at the minimum with nothing owed, neither borrows nor repays", () => {
    for (const claim of [BORROWS, REPAYS]) neverIn(cases.atMinimumNoDebt.inputs, claim);
  });

  it("case 9: four loans owed at the limit, quoted exactly and within the answer limit", () => {
    const { outstanding, endingCash } = cashBudgetResult(ma19Limits.largest.inputs);
    const en = answer("en", ma19Limits.largest.inputs, true);
    for (const { principal, accruedInterest } of outstanding)
      expect(en).toContain(`loan ${principal} (interest ${accruedInterest})`);
    expect(en).toContain(`Year-end cash is ${endingCash}`);
    for (const text of everyAnswer(ma19Limits.largest.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  // AUDIT-09 (D1155) MA19-2 and MA19-5: interest is said only when the rate is not 0; each
  // case asserts only the sentence that changed.
  const rate0 = withMa19({ interestRate: "0" });
  const owedAtRate0 = { ...cases.owedAtYearEnd.inputs, interestRate: "0" };
  const ACCRUED = /未还借款的应计利息|Accrued interest on a loan/u;
  /** The repayment sentence alone: from "repaid at quarter end" to year-end cash. */
  const repaidPart = (text: string) =>
    text.slice(text.search(/季末先还|Repaid at/u), text.search(/年末现金|Year-end cash/u));

  it("MA19-2 none: rate 0 repays principal only, with no interest paid", () => {
    const zh = repaidPart(answer("zh", rate0));
    const en = repaidPart(answer("en", rate0));
    expect(zh).toBe(
      "季末先还最早的借款，利率为 0，不计利息：第 3 季还本 110000.00 元；第 4 季还本 40000.00 元。",
    );
    expect(zh).not.toContain("付息");
    expect(en).toBe(
      "Repaid at quarter end, earliest loans first; the rate is 0, so no interest: Q3 110000.00 principal; Q4 40000.00 principal. ",
    );
    expect(en).not.toContain("interest counted");
  });

  it("MA19-2 charged: the sample keeps principal and interest", () => {
    expect(repaidPart(answer("zh", ma19.inputs))).toContain("利息从借入季算到还款季、首尾都计");
    expect(repaidPart(answer("en", ma19.inputs))).toContain(
      "interest counted from the quarter borrowed",
    );
  });

  it("MA19-5 none: principal owed at rate 0 accrues no interest, nor its principle", () => {
    const zh = answer("zh", owedAtRate0, true);
    const en = answer("en", owedAtRate0, true);
    expect(zh).toContain("年末仍有未还本金，利率为 0，不计利息：第 2 季借款");
    expect(zh).not.toMatch(/应计利息尚未支付|（利息 /u);
    expect(en).toContain("Still owed at year end; the rate is 0, so no interest accrues: Q2 loan");
    expect(en).not.toMatch(/accrued interest not yet paid|\(interest /u);
    for (const text of [zh, en]) expect(text).not.toMatch(ACCRUED);
  });

  it("MA19-5 charged: principal owed at a non-zero rate keeps its accrued interest and principle", () => {
    const zh = answer("zh", cases.owedAtYearEnd.inputs, true);
    const en = answer("en", cases.owedAtYearEnd.inputs, true);
    expect(zh).toContain("年末仍有未还本金，应计利息尚未支付、未计入现金");
    expect(en).toContain(
      "Still owed at year end, its accrued interest not yet paid and not in cash",
    );
    for (const text of [zh, en]) expect(text).toMatch(ACCRUED);
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", ma19.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma19.inputs, false)).not.toContain("会计原理");
  });
});
