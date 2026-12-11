import {
  type CashBudgetBasis,
  type CashBudgetFigures,
  cashBudgetShown,
  type Quarterly,
} from "./cash-budget-calc.ts";
import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";

// FAMA-47 (D1136): MA-19's quarterly cash budget and short-term financing. A subpath export of
// its own (D814) holding the field rules and the pure calculation: the page calculates in the
// browser and the `cashBudget` interpret scope recomputes on the server with the same code. The
// wire schema is cash-budget-schema.ts, the cash flows -calc.ts and the loans -loans.ts. There
// are always four quarters and no name field.

/** The input as typed; every quarterly field has exactly four entries, quarter 1 first. */
export interface CashBudgetInput {
  readonly sales: Quarterly<string>;
  readonly collectRate: string;
  readonly openingReceivables: string;
  readonly purchaseRate: string;
  readonly payRate: string;
  readonly openingPayables: string;
  readonly otherExpenses: Quarterly<string>;
  readonly capitalSpending: Quarterly<string>;
  readonly dividends: Quarterly<string>;
  readonly openingCash: string;
  readonly minimumCash: string;
  readonly borrowUnit: string;
  readonly interestRate: string;
}

export const cashBudgetQuarterlyFields = [
  "sales",
  "otherExpenses",
  "capitalSpending",
  "dividends",
] as const;
export const cashBudgetRateFields = [
  "collectRate",
  "purchaseRate",
  "payRate",
  "interestRate",
] as const;
export const cashBudgetAmountFields = [
  "openingReceivables",
  "openingPayables",
  "openingCash",
  "minimumCash",
  "borrowUnit",
] as const;
export type CashBudgetQuarterlyField = (typeof cashBudgetQuarterlyFields)[number];
export type CashBudgetRateField = (typeof cashBudgetRateFields)[number];
export type CashBudgetAmountField = (typeof cashBudgetAmountFields)[number];
export type CashBudgetScalarField = CashBudgetRateField | CashBudgetAmountField;

export type CashBudgetFieldCode = "required" | "invalid" | "too_large" | "out_of_range";
export type CashBudgetPath =
  | readonly [CashBudgetScalarField]
  | readonly [CashBudgetQuarterlyField, number];
export interface CashBudgetIssue {
  readonly path: CashBudgetPath;
  readonly code: CashBudgetFieldCode;
}

const blank = (value: string) => value.trim() === "";
/** A plain non-negative decimal; the number of places is checked after the range. */
const RATE = /^(?:0|[1-9]\d{0,11})(?:\.(\d+))?$/u;

/** An amount of 0.00 to 999,999,999.99 with at most two places; a negative is out of range. */
function amountIssue(value: string): CashBudgetFieldCode | undefined {
  if (blank(value)) return "required";
  const code = jobCostingFieldIssue("budgetedOverhead", value);
  if (code === "invalid_decimal") return "invalid";
  if (code === "too_small") return "out_of_range";
  return code === "too_large" ? code : undefined;
}

/** The borrowing unit: an amount of at least 0.01. */
function unitIssue(value: string): CashBudgetFieldCode | undefined {
  const code = amountIssue(value);
  if (code) return code;
  return hundredths(value) === 0n ? "out_of_range" : undefined;
}

/** A percentage of 0 to 100 with at most two places; 100.001 is out of range, not malformed. */
function rateIssue(value: string): CashBudgetFieldCode | undefined {
  if (blank(value)) return "required";
  const unsigned = value.startsWith("-") ? value.slice(1) : value;
  const match = RATE.exec(unsigned);
  if (!match) return "invalid";
  const [whole = "0"] = unsigned.split(".");
  const places = match[1] ?? "";
  const above = BigInt(whole) > 100n || (whole === "100" && /[1-9]/u.test(places));
  if (unsigned !== value || above) return "out_of_range";
  return places.length > 2 ? "invalid" : undefined;
}

type FieldRule = (value: string) => CashBudgetFieldCode | undefined;
/** Every field's rule, in the order of the form (and of the wire schema's keys). */
const fieldRules: Record<keyof CashBudgetInput, FieldRule> = {
  sales: amountIssue,
  collectRate: rateIssue,
  openingReceivables: amountIssue,
  purchaseRate: rateIssue,
  payRate: rateIssue,
  openingPayables: amountIssue,
  otherExpenses: amountIssue,
  capitalSpending: amountIssue,
  dividends: amountIssue,
  openingCash: amountIssue,
  minimumCash: amountIssue,
  borrowUnit: unitIssue,
  interestRate: rateIssue,
};

/** Every field's problem in the order of the form; a quarterly row's by quarter. */
export function cashBudgetFieldIssues(input: CashBudgetInput): CashBudgetIssue[] {
  const issues: CashBudgetIssue[] = [];
  for (const [field, rule] of Object.entries(fieldRules) as [keyof CashBudgetInput, FieldRule][]) {
    const value = input[field];
    if (typeof value === "string") {
      const code = rule(value);
      if (code) issues.push({ path: [field as CashBudgetScalarField], code });
    } else
      value.forEach((each, quarter) => {
        const code = rule(each);
        if (code) issues.push({ path: [field as CashBudgetQuarterlyField, quarter], code });
      });
  }
  return issues;
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface CashBudgetFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly CashBudgetIssue[];
}
export type CashBudgetResult = CashBudgetFigures | CashBudgetFieldProblems;

const cents = (values: Quarterly<string>) => values.map(hundredths) as unknown as Quarterly<bigint>;

/**
 * The input as cents and rates in ten-thousandths (a percentage's hundredths); only for input
 * without field issues. It is also the business key the page compares (D1136 ⑤).
 */
export function cashBudgetBasis(input: CashBudgetInput): CashBudgetBasis {
  return {
    sales: cents(input.sales),
    collectRate: hundredths(input.collectRate),
    openingReceivables: hundredths(input.openingReceivables),
    purchaseRate: hundredths(input.purchaseRate),
    payRate: hundredths(input.payRate),
    openingPayables: hundredths(input.openingPayables),
    otherExpenses: cents(input.otherExpenses),
    capitalSpending: cents(input.capitalSpending),
    dividends: cents(input.dividends),
    openingCash: hundredths(input.openingCash),
    minimumCash: hundredths(input.minimumCash),
    borrowUnit: hundredths(input.borrowUnit),
    interestRate: hundredths(input.interestRate),
  };
}

/** MA-19's four quarters, financing and year-end balances. */
export function calculateCashBudget(input: CashBudgetInput): CashBudgetResult {
  const issues = cashBudgetFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return cashBudgetShown(cashBudgetBasis(input));
}

/** The whitelist (D1136 ④): no `status` (UI state) and no `display` (page-only rows). */
export type CashBudgetContextResult = Pick<
  CashBudgetFigures,
  "quarters" | "totals" | "closingReceivables" | "closingPayables" | "outstanding" | "endingCash"
>;

/**
 * What may be said about one result; each entry is decided from its numbers alone. AUDIT-02
 * (D1144): the page reads the same fields as ✦, so neither decides a claim again.
 * - `allRepaid` → page `cash.noOutstanding`; ✦ "every loan is repaid by year end".
 * - `noBorrowing` → page `cash.noLoan`; ✦ "nothing needs to be borrowed".
 */
export interface CashBudgetClaims {
  /** Quarters that borrowed, earliest first. */
  readonly borrowedIn: readonly number[];
  /** Quarters that repaid any principal. */
  readonly repaidIn: readonly number[];
  /** Quarters whose repayment took from two loans or more, earliest loan first. */
  readonly acrossLoans: readonly number[];
  /** Nothing was borrowed all year. */
  readonly noBorrowing: boolean;
  /** Something was borrowed and nothing is owed at year end. */
  readonly allRepaid: boolean;
  /** Some loan is still owed at year end; its interest accrues and is not paid. */
  readonly owedAtYearEnd: boolean;
}

/** S60 rule 23: the cash budget's only claim gate. */
export function cashBudgetClaims(result: CashBudgetContextResult): CashBudgetClaims {
  const quartersWhere = (test: (q: CashBudgetContextResult["quarters"][number]) => boolean) =>
    result.quarters.filter(test).map(({ quarter }) => quarter);
  const borrowedIn = quartersWhere((q) => hundredths(q.borrowed) !== 0n);
  const owedAtYearEnd = result.outstanding.length > 0;
  return {
    borrowedIn,
    repaidIn: quartersWhere((q) => hundredths(q.repaid) !== 0n),
    acrossLoans: quartersWhere((q) => q.repayments.length >= 2),
    noBorrowing: borrowedIn.length === 0,
    allRepaid: borrowedIn.length > 0 && !owedAtYearEnd,
    owedAtYearEnd,
  };
}

/** Whether the loans carry interest at all; read with `repaidIn` and `owedAtYearEnd`. */
export interface CashBudgetAnswerClaims {
  readonly interest: "charged" | "none";
}

/**
 * AUDIT-09 (D1155): what ✦ and the Copilot instruction may say about interest; the page does not
 * read it. `interest` is decided from the input rate being exactly 0 ("0" and "0.00" alike), never
 * from the rounded interest: a non-zero rate whose interest rounds to 0.00 stays `charged`.
 * - `charged` + `repaidIn` → ✦ "还本 X 元、付息 Y 元"; Copilot "Repays principal with its interest".
 * - `none` + `repaidIn` → ✦ "利率为 0，不计利息"; Copilot "the interest rate is 0, so no interest is paid".
 * - `charged` + `owedAtYearEnd` → ✦ "应计利息尚未支付" and the accrued principle; Copilot "its
 *   accrued interest is not yet paid".
 * - `none` + `owedAtYearEnd` → ✦ "利率为 0，不计利息"; Copilot "no interest accrues on it".
 */
export function cashBudgetAnswerClaims({
  interestRate,
}: Pick<CashBudgetInput, "interestRate">): CashBudgetAnswerClaims {
  return { interest: hundredths(interestRate) === 0n ? "none" : "charged" };
}

export {
  type CashBudgetBasis,
  type CashBudgetDisplay,
  type CashBudgetFigures,
  type CashBudgetQuarter,
  type CashOutstanding,
  type CashRepayment,
  cashBudgetShown,
  QUARTERS,
  type Quarterly,
} from "./cash-budget-calc.ts";
