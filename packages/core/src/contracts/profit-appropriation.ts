import { z } from "zod";
import {
  hundredths,
  profitAppropriationCents,
  profitAppropriationFigures,
  type ProfitAppropriationFigures,
} from "./profit-appropriation-figures.ts";

// FAMA-25 (D994): profit appropriation and retained earnings (FA-10). A subpath export of its own
// (D814) holding the field rule, the whole-set rule and the pure calculation: the page calculates in
// the browser and the `profitAppropriation` interpret scope recomputes on the server with the same
// code.
export const profitAppropriationFields = [
  "openingRetained",
  "netProfit",
  "statutoryRate",
  "statutoryCapRatio",
  "statutoryReserveBalance",
  "registeredCapital",
  "discretionaryRate",
  "dividends",
] as const;
export type ProfitAppropriationField = (typeof profitAppropriationFields)[number];
/** Eight fixed strings; there are no rows. */
export type ProfitAppropriationInputs = Readonly<Record<ProfitAppropriationField, string>>;

/** How each field is read: a signed or unsigned amount, or a percentage of 0–100. */
export type ProfitAppropriationFieldKind = "signedAmount" | "amount" | "positiveAmount" | "percent";
const kinds: Record<ProfitAppropriationField, ProfitAppropriationFieldKind> = {
  openingRetained: "signedAmount",
  netProfit: "signedAmount",
  statutoryRate: "percent",
  statutoryCapRatio: "percent",
  statutoryReserveBalance: "amount",
  registeredCapital: "positiveAmount",
  discretionaryRate: "percent",
  dividends: "amount",
};
export const profitAppropriationFieldKind = (field: ProfitAppropriationField) => kinds[field];

const AMOUNT_LIMIT = "1000000000000";
const PERCENT_LIMIT = "100";
const signedAmount = /^-?(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const amount = /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const percent = /^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/u;

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(size: string, limit: string): boolean {
  const [integer = "", fraction = ""] = size.split(".");
  if (integer.length < limit.length) return false;
  return integer > limit || (integer === limit && /[1-9]/u.test(fraction));
}
const isZero = (size: string) => !/[1-9]/u.test(size);

export type ProfitAppropriationFieldCode = "invalid_decimal" | "too_large" | "too_small";
export type ProfitAppropriationIssueCode =
  | ProfitAppropriationFieldCode
  | "dividends_exceed_distributable";
export interface ProfitAppropriationIssue {
  readonly field: ProfitAppropriationField;
  readonly code: ProfitAppropriationIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function profitAppropriationFieldIssue(
  field: ProfitAppropriationField,
  value: unknown,
): ProfitAppropriationFieldCode | undefined {
  const kind = kinds[field];
  const pattern = { signedAmount, amount, positiveAmount: amount, percent }[kind];
  if (typeof value !== "string" || !pattern.test(value)) return "invalid_decimal";
  if (kind === "percent") return exceeds(value, PERCENT_LIMIT) ? "too_large" : undefined;
  if (kind === "positiveAmount" && isZero(value)) return "too_small";
  const negative = value.startsWith("-");
  if (!exceeds(negative ? value.slice(1) : value, AMOUNT_LIMIT)) return undefined;
  return negative ? "too_small" : "too_large";
}

/** Every field's problem, in the order of the form; the whole-set rule is not checked here. */
export function profitAppropriationFieldIssues(
  inputs: ProfitAppropriationInputs,
): ProfitAppropriationIssue[] {
  return profitAppropriationFields.flatMap((field) => {
    const code = profitAppropriationFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
}

/** The whole-set rule (D994): the dividends may not exceed what is left for the investors. */
function dividendIssues(inputs: ProfitAppropriationInputs): ProfitAppropriationIssue[] {
  const { availableToInvestors, dividends } = profitAppropriationCents(inputs);
  const room = availableToInvestors > 0n ? availableToInvestors : 0n;
  return dividends > room ? [{ field: "dividends", code: "dividends_exceed_distributable" }] : [];
}

/** The field problems, or else the whole-set rule. Only the calculation runs the latter. */
export function profitAppropriationIssues(
  inputs: ProfitAppropriationInputs,
): ProfitAppropriationIssue[] {
  const issues = profitAppropriationFieldIssues(inputs);
  return issues.length ? issues : dividendIssues(inputs);
}

const text = z.string().max(40);
/** Exactly these eight fields, each by the rule above. A `result` sent along fails as unknown. */
export const profitAppropriationInputSchema = z
  .strictObject(
    Object.fromEntries(profitAppropriationFields.map((field) => [field, text])) as Record<
      ProfitAppropriationField,
      typeof text
    >,
  )
  .superRefine((inputs, context) => {
    for (const { field, code } of profitAppropriationFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [field], message: code });
  });

export type ProfitAppropriationResult =
  | ProfitAppropriationFigures
  | { readonly status: "invalid"; readonly issues: readonly ProfitAppropriationIssue[] };

/** FA-10's appropriation step by step with the journal preview, or the problems. */
export function calculateProfitAppropriation(
  inputs: ProfitAppropriationInputs,
): ProfitAppropriationResult {
  const issues = profitAppropriationIssues(inputs);
  return issues.length ? { status: "invalid", issues } : profitAppropriationFigures(inputs);
}

/**
 * AUDIT-03 (D1145 ③): what FA-10 may say about losses, in cents. The page, the ✦ answer and the
 * scope's claims instruction all read it:
 * - `lossRecovered` (the amount made good is not 0) → `appropriation.flag.lossRecovered`, the ✦
 *   "先弥补以前年度亏损" / "first makes good" clause, and the instruction to say it first;
 * - `unrecoveredLoss` (`availableToInvestors` below 0) → `appropriation.flag.unrecovered` and the
 *   ✦ "尚有未弥补的亏损" / "a loss not yet made good" sentence.
 * AUDIT-10 (D1159, FA10-3):
 * - `statutoryReachesCap` (not capped, and a statutory reserve above 0 equal to the room) →
 *   `appropriation.flag.reachesCap`, the ✦ "恰好达到累计上限" / "exactly reaches its cap"
 *   sentence and the instruction's matching claim; later years only while the balance stays there.
 */
export interface ProfitAppropriationClaims {
  readonly lossRecovered: boolean;
  readonly unrecoveredLoss: boolean;
  readonly statutoryReachesCap: boolean;
}

export function profitAppropriationClaims(
  result: Pick<
    ProfitAppropriationFigures,
    | "lossRecovered"
    | "availableToInvestors"
    | "statutoryCapped"
    | "statutoryReserve"
    | "statutoryRoom"
  >,
): ProfitAppropriationClaims {
  const statutoryReserve = hundredths(result.statutoryReserve);
  return {
    lossRecovered: hundredths(result.lossRecovered) !== 0n,
    unrecoveredLoss: hundredths(result.availableToInvestors) < 0n,
    statutoryReachesCap:
      !result.statutoryCapped &&
      statutoryReserve > 0n &&
      statutoryReserve === hundredths(result.statutoryRoom),
  };
}

/**
 * AUDIT-05 (D1152, FA10-2 and FA10-4): which reserves are drawn and whether a dividend is
 * declared, in cents. Only the ✦ answer and the scope's claims instruction read it, so it is kept
 * apart from `profitAppropriationClaims`, which the page reads:
 * - `reservesDrawn` `both` → ✦ "先提取法定……再提取任意……" / "drawn first, then …" and the
 *   instruction to quote both in that order; `statutoryOnly` → ✦ "未提取任意盈余公积";
 *   `discretionaryOnly` → ✦ "未提取法定盈余公积"; `none` → ✦ "本年未提取盈余公积" and the
 *   instruction to name no order;
 * - `dividendsDeclared` `declared` → ✦ "宣告现金股利 D 元后"; `none` → ✦ "本年未宣告现金股利".
 */
export interface ProfitAppropriationAnswerClaims {
  readonly reservesDrawn: "both" | "statutoryOnly" | "discretionaryOnly" | "none";
  readonly dividendsDeclared: "declared" | "none";
}

export function profitAppropriationAnswerClaims(
  result: Pick<
    ProfitAppropriationFigures,
    "statutoryReserve" | "discretionaryReserve" | "dividends"
  >,
): ProfitAppropriationAnswerClaims {
  return {
    reservesDrawn: reservesDrawnOf(
      hundredths(result.statutoryReserve) !== 0n,
      hundredths(result.discretionaryReserve) !== 0n,
    ),
    dividendsDeclared: hundredths(result.dividends) !== 0n ? "declared" : "none",
  };
}

function reservesDrawnOf(
  statutory: boolean,
  discretionary: boolean,
): ProfitAppropriationAnswerClaims["reservesDrawn"] {
  if (statutory && discretionary) return "both";
  if (statutory) return "statutoryOnly";
  return discretionary ? "discretionaryOnly" : "none";
}

export { profitAppropriationEntryAccounts } from "./profit-appropriation-figures.ts";
export type {
  ProfitAppropriationAccount,
  ProfitAppropriationCents,
  ProfitAppropriationEntry,
  ProfitAppropriationEntryKind,
  ProfitAppropriationEntryLine,
  ProfitAppropriationFigures,
} from "./profit-appropriation-figures.ts";
