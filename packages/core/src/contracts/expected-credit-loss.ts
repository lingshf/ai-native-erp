import {
  type DebtInvestmentFieldCode,
  type DebtInvestmentInputs,
  debtInvestmentExact,
  debtInvestmentFieldIssue,
  debtInvestmentFieldIssues,
  type DebtInvestmentIssue,
  hundredths,
  money,
} from "./debt-investment.ts";
import {
  type ExpectedCreditLossAssessment,
  type ExpectedCreditLossFigures,
  type ExpectedCreditLossRefusal,
  expectedCreditLossShown,
} from "./expected-credit-loss-figures.ts";

// FAMA-36 (D1070): impairment of a debt investment at amortised cost in three stages (FA-18,
// FIN-4). FA-15's bond plus the stage and expected credit loss the user gives at the end of periods
// 1..m. FIN-1's rules and exact calculation are called, never copied; this file adds the
// assessments' rules. The wire schema is expected-credit-loss-schema.ts; the figures -figures.ts.

export interface ExpectedCreditLossInputs extends DebtInvestmentInputs {
  /** 1..n − 1 period-end assessments, of periods 1..m. */
  readonly assessments: readonly ExpectedCreditLossAssessment[];
}

/** At most n − 1 assessments; 59 when the number of periods is not yet valid. */
export const ASSESSMENT_MAX_ROWS = 59;
const STAGE_MAX = 3n;

export type ExpectedCreditLossFieldCode = DebtInvestmentFieldCode | "count_mismatch";
export type AssessmentField = keyof ExpectedCreditLossAssessment;
export type ExpectedCreditLossIssuePath =
  | DebtInvestmentIssue["path"]
  | readonly ["assessments"]
  | readonly ["assessments", number, AssessmentField];
export interface ExpectedCreditLossIssue {
  readonly path: ExpectedCreditLossIssuePath;
  readonly code: ExpectedCreditLossFieldCode;
}

/** A stage: FIN-1's whole-number rule, then 1–3. */
export function expectedCreditLossStageIssue(value: unknown): DebtInvestmentFieldCode | undefined {
  const code = debtInvestmentFieldIssue("periods", value);
  if (code) return code;
  return BigInt(value as string) > STAGE_MAX ? "too_large" : undefined;
}
/** An expected loss: FIN-1's transaction-cost rule, 0.00–999,999,999.99, two places. */
export const expectedCreditLossAmountIssue = (value: unknown) =>
  debtInvestmentFieldIssue("transactionCosts", value);

/** The most assessments the periods allow: n − 1, or 59 while n is not valid. */
export function assessmentLimit(periods: string): number {
  return debtInvestmentFieldIssue("periods", periods) ? ASSESSMENT_MAX_ROWS : Number(periods) - 1;
}

const fieldOf = (item: unknown, field: AssessmentField): unknown =>
  typeof item === "object" && item !== null ? (item as Record<string, unknown>)[field] : undefined;

/** The count's problem, then each item's stage and expected loss by index. */
function assessmentIssues(assessments: unknown, periods: string): ExpectedCreditLossIssue[] {
  if (!Array.isArray(assessments)) return [{ path: ["assessments"], code: "count_mismatch" }];
  const count = assessments.length;
  const counted =
    count === 0 || count > assessmentLimit(periods)
      ? [{ path: ["assessments"], code: "count_mismatch" } as const]
      : [];
  const items = assessments.flatMap((item: unknown, index): ExpectedCreditLossIssue[] => {
    const stage = expectedCreditLossStageIssue(fieldOf(item, "stage"));
    const loss = expectedCreditLossAmountIssue(fieldOf(item, "expectedLoss"));
    return [
      ...(stage ? [{ path: ["assessments", index, "stage"], code: stage } as const] : []),
      ...(loss ? [{ path: ["assessments", index, "expectedLoss"], code: loss } as const] : []),
    ];
  });
  return [...counted, ...items];
}

/** Some field is malformed, out of range or above its period's carrying amount. */
export interface ExpectedCreditLossFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ExpectedCreditLossIssue[];
  /** Periods 1..m's closing gross carrying amounts, once the bond has an effective rate. */
  readonly closingGross?: readonly string[];
}
export type ExpectedCreditLossResult =
  | ExpectedCreditLossFigures
  | ExpectedCreditLossRefusal
  | ExpectedCreditLossFieldProblems;

/**
 * FA-18's figures; FIN-1's reason alone when no effective rate exists; or field problems. Each
 * expected loss is checked against its period's carrying amount only once every field is
 * well-formed and the effective rate exists (D1070 ②).
 */
export function calculateExpectedCreditLoss(
  inputs: ExpectedCreditLossInputs,
): ExpectedCreditLossResult {
  const issues = [
    ...debtInvestmentFieldIssues(inputs),
    ...assessmentIssues(inputs.assessments, inputs.periods),
  ];
  if (issues.length) return { status: "fieldIssues", issues };
  const exact = debtInvestmentExact(inputs);
  if (exact.status === "invalid") return { status: "invalid", reason: exact.reason };
  const closing = inputs.assessments.map((_, index) => exact.schedule[index]?.closing ?? 0n);
  const capped = inputs.assessments.flatMap((item, index): ExpectedCreditLossIssue[] =>
    hundredths(item.expectedLoss) > (closing[index] as bigint)
      ? [{ path: ["assessments", index, "expectedLoss"], code: "too_large" }]
      : [],
  );
  if (capped.length)
    return { status: "fieldIssues", issues: capped, closingGross: closing.map(money) };
  return expectedCreditLossShown(exact, inputs.assessments);
}

/** Every field's problem, the carrying-amount cap included; empty when the set calculates. */
export function expectedCreditLossFieldIssues(
  inputs: ExpectedCreditLossInputs,
): readonly ExpectedCreditLossIssue[] {
  const result = calculateExpectedCreditLoss(inputs);
  return result.status === "fieldIssues" ? result.issues : [];
}

export {
  expectedCreditLossAccounts,
  expectedCreditLossContextResult,
  expectedCreditLossSteps,
} from "./expected-credit-loss-figures.ts";

export interface ExpectedCreditLossAnswerClaims {
  readonly impairment: "charge" | "reversal" | "none";
}

/**
 * AUDIT-06 (D1154, FA18-3): what one row's `impairment` lets the ✦ answer call it. Exact cents only.
 * - above 0 → `charge`: ✦ "本期只计提 X 元" / "this period charges only X";
 * - below 0 → `reversal`: ✦ "本期只转回 X 元" / "this period reverses only X";
 * - 0.00 → `none`: ✦ "本期不计提也不转回" / "this period neither charges nor reverses".
 * The Copilot instruction names all three in one sentence, so it reads none of these.
 */
export function expectedCreditLossAnswerClaims(row: {
  readonly impairment: string;
}): ExpectedCreditLossAnswerClaims {
  const impairment = hundredths(row.impairment);
  if (impairment === 0n) return { impairment: "none" };
  return { impairment: impairment > 0n ? "charge" : "reversal" };
}

/**
 * AUDIT-11 (D1160, FA18-4): whether a row's expected loss equals the one before it, compared in
 * exact cents so "300000" and "300000.00" agree. True → ✦ "预期信用损失不变也有转回 X 元" /
 * "Expected losses are unchanged, yet X is reversed".
 */
export function expectedLossUnchanged(opening: string, expectedLoss: string): boolean {
  return hundredths(opening) === hundredths(expectedLoss);
}

export type {
  ExpectedCreditLossAccount,
  ExpectedCreditLossAssessment,
  ExpectedCreditLossContextResult,
  ExpectedCreditLossEntry,
  ExpectedCreditLossExcerpt,
  ExpectedCreditLossExcerptRow,
  ExpectedCreditLossFigures,
  ExpectedCreditLossLine,
  ExpectedCreditLossRefusal,
  ExpectedCreditLossRow,
  ExpectedCreditLossStep,
  InterestBasis,
} from "./expected-credit-loss-figures.ts";
