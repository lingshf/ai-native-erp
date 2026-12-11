import { fairValueInvestmentShown, money } from "./fair-value-investment-figures.ts";
import type { FairValueInvestmentFigures } from "./fair-value-investment-shapes.ts";
import type { FvociDebtFieldCode } from "./fvoci-debt.ts";

// FAMA-35 (D1068): one equity investment classified two ways, at fair value through profit or loss
// (FVTPL) and designated at fair value through other comprehensive income (FVOCI equity), side by
// side on the same inputs (FA-17, FIN-3). The page calculates in the browser and the
// `fairValueInvestment` interpret scope recomputes on the server with the same code. No effective
// interest method and no FIN-1 / FIN-2 function is called; only their field codes are reused. The
// wire schema is fair-value-investment-schema.ts; the figures fair-value-investment-figures.ts.

export interface FairValueInvestmentInputs {
  /** The purchase price without transaction costs, 0.01–999,999,999.99. */
  readonly purchasePrice: string;
  /** 0.00–999,999,999.99. */
  readonly transactionCosts: string;
  /** The closing fair values before the sale, 0..59 items, each 0.00–999,999,999.99. */
  readonly fairValues: readonly string[];
  /** The cash dividends of the whole holding, 0.00–999,999,999.99. */
  readonly dividends: string;
  /** The sale proceeds, 0.00–999,999,999.99. */
  readonly disposalPrice: string;
}
export const fairValueInvestmentAmountFields = [
  "purchasePrice",
  "transactionCosts",
  "dividends",
  "disposalPrice",
] as const;
export type FairValueInvestmentAmountField = (typeof fairValueInvestmentAmountFields)[number];
/** At most 59 closing fair values: the sale is in period m + 1 ≤ 60. */
export const FAIR_VALUE_MAX_ROWS = 59;

/** FIN-1's decimal codes and FIN-2's count code; no new code (D1068). */
export type FairValueInvestmentFieldCode = Exclude<FvociDebtFieldCode, "invalid_integer">;
export type FairValueInvestmentIssuePath =
  | readonly [FairValueInvestmentAmountField]
  | readonly ["fairValues"]
  | readonly ["fairValues", number];
export interface FairValueInvestmentIssue {
  readonly path: FairValueInvestmentIssuePath;
  readonly code: FairValueInvestmentFieldCode;
}

const AMOUNT_MAX = 99_999_999_999n;
/** Any sign, at most two places; the integer part is capped so the bound check stays exact. */
const DECIMAL = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/u;

/** A well-formed amount of at most two places as whole cents, keeping its sign (D1044: own parser). */
export function cents(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}

/** The bounds as text, for the page's "too small" and "too large" messages. */
export const fairValueInvestmentLimits = (
  field: FairValueInvestmentAmountField | "fairValues",
) => ({
  min: field === "purchasePrice" ? "0.01" : "0.00",
  max: money(AMOUNT_MAX),
});

/** The problem with one amount, or undefined when it is well-formed and in range (D900). */
export function fairValueAmountIssue(
  value: unknown,
  min = 0n,
): FairValueInvestmentFieldCode | undefined {
  if (typeof value !== "string" || !DECIMAL.test(value)) return "invalid_decimal";
  const size = cents(value);
  if (size < min) return "too_small";
  return size > AMOUNT_MAX ? "too_large" : undefined;
}
/** One amount field's problem: the purchase price must be above zero, the others at least zero. */
export const fairValueInvestmentFieldIssue = (
  field: FairValueInvestmentAmountField,
  value: unknown,
) => fairValueAmountIssue(value, field === "purchasePrice" ? 1n : 0n);

/** Not an array or more than 59 items: the count; then each item's problem by index. */
function fairValueIssues(fairValues: unknown): FairValueInvestmentIssue[] {
  if (!Array.isArray(fairValues) || fairValues.length > FAIR_VALUE_MAX_ROWS)
    return [{ path: ["fairValues"], code: "count_mismatch" }];
  return fairValues.flatMap((value: unknown, index): FairValueInvestmentIssue[] => {
    const code = fairValueAmountIssue(value);
    return code ? [{ path: ["fairValues", index], code }] : [];
  });
}

/** Every field's problem in the order of the form: buy, hold, sell. */
export function fairValueInvestmentFieldIssues(
  inputs: FairValueInvestmentInputs,
): FairValueInvestmentIssue[] {
  const issueOf = (field: FairValueInvestmentAmountField): FairValueInvestmentIssue[] => {
    const code = fairValueInvestmentFieldIssue(field, inputs[field]);
    return code ? [{ path: [field], code }] : [];
  };
  return [
    ...issueOf("purchasePrice"),
    ...issueOf("transactionCosts"),
    ...fairValueIssues(inputs.fairValues),
    ...issueOf("dividends"),
    ...issueOf("disposalPrice"),
  ];
}

/** Some field is malformed or out of range; nothing is calculated. A valid set always calculates. */
export interface FairValueInvestmentFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly FairValueInvestmentIssue[];
}
export type FairValueInvestmentResult =
  | FairValueInvestmentFigures
  | FairValueInvestmentFieldProblems;

/** FA-17's two columns, the fair-value table and both previews; or the fields' problems. */
export function calculateFairValueInvestment(
  inputs: FairValueInvestmentInputs,
): FairValueInvestmentResult {
  const issues = fairValueInvestmentFieldIssues(inputs);
  if (issues.length) return { status: "fieldIssues", issues };
  return fairValueInvestmentShown({
    purchasePrice: cents(inputs.purchasePrice),
    transactionCosts: cents(inputs.transactionCosts),
    fairValues: inputs.fairValues.map(cents),
    dividends: cents(inputs.dividends),
    disposalPrice: cents(inputs.disposalPrice),
  });
}

export interface FairValueInvestmentAnswerClaims {
  readonly dividends: "received" | "none";
  readonly transactionCostsIncurred: boolean;
}

/**
 * AUDIT-06 (D1154, FA17-4): whether the ✦ answer may speak of dividends. Exact cents only.
 * - `fvtpl.dividendIncome` not 0 → `received`: ✦ "现金股利 X 元两列都计入投资收益……只有股利" /
 *   "Dividends of X are investment income in both columns … dividends only";
 * - 0 → `none`: ✦ "本期没有现金股利……FVOCI 权益没有计入损益的项目" / "There are no cash dividends …
 *   FVOCI equity has nothing in profit or loss".
 * AUDIT-11 (D1160, FA17-1): whether there are transaction costs. Exact cents only.
 * - `fvtpl.transactionCostExpense` not 0 → true: ✦ "交易费用 X 元：交易性金融资产冲减投资收益……";
 * - 0 → false: ✦ "本例没有交易费用……两列初始金额相同" / "There are no transaction costs … both
 *   columns start at X".
 * The Copilot instruction carries both cases of each in one sentence, so it reads none of these.
 */
export function fairValueInvestmentAnswerClaims(result: {
  readonly fvtpl: Pick<
    FairValueInvestmentFigures["fvtpl"],
    "dividendIncome" | "transactionCostExpense"
  >;
}): FairValueInvestmentAnswerClaims {
  return {
    dividends: cents(result.fvtpl.dividendIncome) === 0n ? "none" : "received",
    transactionCostsIncurred: cents(result.fvtpl.transactionCostExpense) !== 0n,
  };
}

export { fairValueInvestmentContextResult, money } from "./fair-value-investment-figures.ts";
export {
  fairValueInvestmentSteps,
  fvociEquityAccounts,
  fvtplAccounts,
} from "./fair-value-investment-shapes.ts";
export type {
  FairValueInvestmentContextResult,
  FairValueInvestmentFigures,
  FairValueRow,
  FvociEquityAccount,
  FvociEquityColumn,
  FvociEquityEntry,
  FvtplAccount,
  FvtplColumn,
  FvtplEntry,
  InvestmentEntry,
  InvestmentLine,
  FairValueInvestmentStep,
} from "./fair-value-investment-shapes.ts";
