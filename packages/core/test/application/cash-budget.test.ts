// FAMA-47 (D1136) AC 1–3 and 5: MA-19's hand-calculated figures and contrasts 2–9 in every key
// and its order; case 10's field errors and the other codes; the strict wire schema; and the
// claim gate, case by case. The identities over random input are in cash-budget-properties.test.ts.
import {
  type CashBudgetContextResult,
  type CashBudgetInput,
  calculateCashBudget,
  cashBudgetAnswerClaims,
  cashBudgetClaims,
} from "@erp/core/application";
import { cashBudgetInputSchema } from "@erp/core/contracts/cash-budget-schema";
import {
  type CashBudgetContrast,
  ma19CashBudget as ma19,
  ma19Contrasts,
  ma19FieldErrors,
  ma19Limits,
  withMa19,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

const issuesOf = (input: CashBudgetInput) => {
  const result = calculateCashBudget(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const codeOf = (changes: Partial<CashBudgetInput>) =>
  issuesOf(withMa19(changes)).map(({ path, code }) => `${path.join(".")} ${code}`);
const claimsOf = ({ expected }: CashBudgetContrast) =>
  cashBudgetClaims(expected satisfies CashBudgetContextResult);

describe("MA-19 cash budget", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateCashBudget(ma19.inputs))).toBe(JSON.stringify(ma19.expected));
  });

  it.each(Object.entries({ ...ma19Contrasts, ...ma19Limits }))(
    "matches the %s contrast in every key",
    (_, contrast) => {
      expect(JSON.stringify(calculateCashBudget(contrast.inputs))).toBe(
        JSON.stringify(contrast.expected),
      );
    },
  );
});

describe("MA-19 field rules", () => {
  it("case 10: two out of range, one required, one too large; no figures are shown", () => {
    expect(calculateCashBudget(ma19FieldErrors).status).toBe("fieldIssues");
    expect(issuesOf(ma19FieldErrors)).toEqual([
      { path: ["collectRate"], code: "required" },
      { path: ["dividends", 2], code: "too_large" },
      { path: ["borrowUnit"], code: "out_of_range" },
      { path: ["interestRate"], code: "out_of_range" },
    ]);
  });

  it("amounts: two places at most, never negative, up to 999,999,999.99", () => {
    expect(codeOf({ openingCash: "999999999.99", minimumCash: "0" })).toEqual([]);
    expect(codeOf({ openingCash: "1.234" })).toEqual(["openingCash invalid"]);
    expect(codeOf({ openingCash: "1,000" })).toEqual(["openingCash invalid"]);
    expect(codeOf({ sales: ["-1.00", "0", "0", "0"] })).toEqual(["sales.0 out_of_range"]);
    expect(codeOf({ capitalSpending: ["0", " ", "0", "0"] })).toEqual([
      "capitalSpending.1 required",
    ]);
  });

  it("rates: 0 to 100 with two places; the unit is at least 0.01", () => {
    expect(codeOf({ collectRate: "0", payRate: "100", interestRate: "0.01" })).toEqual([]);
    expect(codeOf({ purchaseRate: "12.345" })).toEqual(["purchaseRate invalid"]);
    expect(codeOf({ purchaseRate: "100.01" })).toEqual(["purchaseRate out_of_range"]);
    expect(codeOf({ payRate: "-5" })).toEqual(["payRate out_of_range"]);
    expect(codeOf({ payRate: "5%" })).toEqual(["payRate invalid"]);
    expect(codeOf({ borrowUnit: "0.01" })).toEqual([]);
    expect(codeOf({ borrowUnit: "0.00" })).toEqual(["borrowUnit out_of_range"]);
  });

  it("the wire schema takes exactly the inputs, four quarters each, and carries the codes", () => {
    const fails = (input: unknown) => cashBudgetInputSchema.safeParse(input).success === false;
    expect(fails({ ...ma19.inputs, result: ma19.expected })).toBe(true);
    expect(fails({ ...ma19.inputs, name: "甲" })).toBe(true);
    expect(fails({ ...ma19.inputs, sales: ["1", "2", "3"] })).toBe(true);
    expect(fails({ ...ma19.inputs, dividends: ["0", "0", "0", "0", "0"] })).toBe(true);
    const { interestRate: _, ...missing } = ma19.inputs;
    expect(fails(missing)).toBe(true);
    const parsed = cashBudgetInputSchema.safeParse(ma19FieldErrors);
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["collectRate"], "required"],
      [["dividends", 2], "too_large"],
      [["borrowUnit"], "out_of_range"],
      [["interestRate"], "out_of_range"],
    ]);
    expect(cashBudgetInputSchema.parse(ma19.inputs)).toEqual(ma19.inputs);
  });
});

describe("MA-19 claim gate (S60 rule 23)", () => {
  it("the sample borrows in quarter 2, repays in 3 and 4, and is repaid in full", () => {
    expect(claimsOf(ma19)).toEqual({
      borrowedIn: [2],
      repaidIn: [3, 4],
      acrossLoans: [],
      noBorrowing: false,
      allRepaid: true,
      owedAtYearEnd: false,
    });
  });

  it("each contrast allows exactly its own claims", () => {
    expect(claimsOf(ma19Contrasts.noBorrowing)).toMatchObject({
      borrowedIn: [],
      repaidIn: [],
      noBorrowing: true,
      allRepaid: false,
    });
    expect(claimsOf(ma19Contrasts.owedAtYearEnd)).toMatchObject({
      allRepaid: false,
      owedAtYearEnd: true,
    });
    expect(claimsOf(ma19Contrasts.twoLoans)).toMatchObject({
      borrowedIn: [1, 2],
      acrossLoans: [4],
      owedAtYearEnd: true,
    });
    expect(claimsOf(ma19Contrasts.atMinimumWithDebt)).toMatchObject({
      borrowedIn: [2],
      repaidIn: [4],
    });
    expect(claimsOf(ma19Limits.largest)).toMatchObject({
      borrowedIn: [1, 2, 3, 4],
      repaidIn: [],
      owedAtYearEnd: true,
    });
  });
});

describe("MA-19 interest claim (AUDIT-09, D1155)", () => {
  it("a rate of exactly 0, written either way, charges no interest", () => {
    for (const interestRate of ["0", "0.00"])
      expect(cashBudgetAnswerClaims({ interestRate })).toEqual({ interest: "none" });
  });

  it("the sample's rate charges interest", () => {
    expect(cashBudgetAnswerClaims(ma19.inputs)).toEqual({ interest: "charged" });
  });

  it("a non-zero rate stays charged even when a repayment's interest rounds to 0.00", () => {
    // A 10.00 loan in Q2 (capital spending cut so Q2 falls 10.00 short) at 0.01% per quarter:
    // repaid in Q3 with 10.00 × 0.0001 × 2 = 0.002 of interest, shown 0.00.
    const input = withMa19({
      capitalSpending: ["0", "150010.00", "0", "0"],
      borrowUnit: "0.01",
      interestRate: "0.01",
    });
    const result = calculateCashBudget(input);
    if (result.status !== "ok") throw new Error("expected figures");
    expect(result.quarters[2]?.repayments).toEqual([
      { borrowedIn: 2, principal: "10.00", interest: "0.00" },
    ]);
    expect(cashBudgetAnswerClaims(input)).toEqual({ interest: "charged" });
  });
});
