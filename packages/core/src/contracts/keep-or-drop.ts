import { z } from "zod";
import { fixed } from "./exact-decimal.ts";

// FAMA-23 (D980): keep or drop a loss-making product line (MA-11). A subpath export of its own
// (D814) holding the field rule and the pure calculation: the page calculates in the browser and
// the `keepOrDrop` interpret scope recomputes on the server with the same code. Every input has at
// most two places and every figure is a sum or difference, so exact and shown agree.
export const keepOrDropFields = [
  "revenue",
  "variableCost",
  "avoidableFixedCost",
  "allocatedFixedCost",
  "alternativeIncome",
  "otherProductsProfit",
] as const;
export type KeepOrDropField = (typeof keepOrDropFields)[number];
/** Six fixed strings; there are no rows. */
export type KeepOrDropInputs = Readonly<Record<KeepOrDropField, string>>;

/** The one field that may be negative: the other products may make a loss. */
export const isKeepOrDropSignedField = (field: KeepOrDropField) => field === "otherProductsProfit";

const LIMIT = "1000000000000";
const amount = /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const signedAmount = /^-?(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(size: string): boolean {
  const [integer = "", fraction = ""] = size.split(".");
  if (integer.length < LIMIT.length) return false;
  return integer !== LIMIT || /[1-9]/u.test(fraction);
}

export type KeepOrDropIssueCode = "invalid_decimal" | "too_large" | "too_small";
export interface KeepOrDropIssue {
  readonly field: KeepOrDropField;
  readonly code: KeepOrDropIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function keepOrDropFieldIssue(
  field: KeepOrDropField,
  value: unknown,
): KeepOrDropIssueCode | undefined {
  const pattern = isKeepOrDropSignedField(field) ? signedAmount : amount;
  if (typeof value !== "string" || !pattern.test(value)) return "invalid_decimal";
  const negative = value.startsWith("-");
  if (!exceeds(negative ? value.slice(1) : value)) return undefined;
  return negative ? "too_small" : "too_large";
}

/** Every field's problem, in the order of the form; there is no whole-set rule (D980). */
export function keepOrDropIssues(inputs: KeepOrDropInputs): KeepOrDropIssue[] {
  return keepOrDropFields.flatMap((field) => {
    const code = keepOrDropFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
}

const text = z.string().max(40);
/** Exactly these six fields, each by the rule above. A `result` sent along fails as unknown. */
export const keepOrDropInputSchema = z
  .strictObject(
    Object.fromEntries(keepOrDropFields.map((field) => [field, text])) as Record<
      KeepOrDropField,
      typeof text
    >,
  )
  .superRefine((inputs, context) => {
    for (const { field, code } of keepOrDropIssues(inputs))
      context.addIssue({ code: "custom", path: [field], message: code });
  });

/** A well-formed amount of at most two places as a whole number of cents. */
function centsOf(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const cents = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -cents : cents;
}

const money = (cents: bigint) => fixed(cents, 2);

export interface KeepOrDropExact {
  /** Every amount below is in cents. */
  readonly contributionMargin: bigint;
  /** Contribution margin less the avoidable fixed cost: what dropping gives up. */
  readonly segmentMargin: bigint;
  /** Segment margin less the allocated common fixed cost; for contrast only. */
  readonly operatingProfit: bigint;
  /** Alternative income less the segment margin: the company's profit change on dropping. */
  readonly change: bigint;
  readonly keepProfit: bigint;
  readonly dropProfit: bigint;
}

/** The exact figures of inputs that pass every rule (D980). */
export function keepOrDropExact(inputs: KeepOrDropInputs): KeepOrDropExact {
  const contributionMargin = centsOf(inputs.revenue) - centsOf(inputs.variableCost);
  const segmentMargin = contributionMargin - centsOf(inputs.avoidableFixedCost);
  const allocated = centsOf(inputs.allocatedFixedCost);
  const operatingProfit = segmentMargin - allocated;
  const alternativeIncome = centsOf(inputs.alternativeIncome);
  const others = centsOf(inputs.otherProductsProfit);
  return {
    contributionMargin,
    segmentMargin,
    operatingProfit,
    change: alternativeIncome - segmentMargin,
    keepProfit: others + operatingProfit,
    dropProfit: others - allocated + alternativeIncome,
  };
}

export type KeepOrDropDecision = "keep" | "drop" | "indifferent";
/** The keys and their order are fixed by the task book (FAMA-23 `result`). */
export interface KeepOrDropFigures {
  readonly status: "value";
  readonly product: {
    readonly revenue: string;
    readonly variableCost: string;
    readonly contributionMargin: string;
    readonly avoidableFixedCost: string;
    readonly segmentMargin: string;
    readonly allocatedFixedCost: string;
    readonly operatingProfit: string;
  };
  readonly alternativeIncome: string;
  readonly change: string;
  readonly decision: KeepOrDropDecision;
  readonly companyProfit: { readonly keep: string; readonly drop: string };
}

function decisionOf(change: bigint): KeepOrDropDecision {
  if (change > 0n) return "drop";
  return change < 0n ? "keep" : "indifferent";
}

/** Every figure of MA-11 as shown; inputs keep their two-place form. */
export function keepOrDropFigures(inputs: KeepOrDropInputs): KeepOrDropFigures {
  const exact = keepOrDropExact(inputs);
  const shown = (value: string) => money(centsOf(value));
  return {
    status: "value",
    product: {
      revenue: shown(inputs.revenue),
      variableCost: shown(inputs.variableCost),
      contributionMargin: money(exact.contributionMargin),
      avoidableFixedCost: shown(inputs.avoidableFixedCost),
      segmentMargin: money(exact.segmentMargin),
      allocatedFixedCost: shown(inputs.allocatedFixedCost),
      operatingProfit: money(exact.operatingProfit),
    },
    alternativeIncome: shown(inputs.alternativeIncome),
    change: money(exact.change),
    decision: decisionOf(exact.change),
    companyProfit: { keep: money(exact.keepProfit), drop: money(exact.dropProfit) },
  };
}

export type KeepOrDropResult =
  | KeepOrDropFigures
  | { readonly status: "invalid"; readonly issues: readonly KeepOrDropIssue[] };

/** MA-11's product profit, the change on dropping and the decision, or the field problems. */
export function calculateKeepOrDrop(inputs: KeepOrDropInputs): KeepOrDropResult {
  const issues = keepOrDropIssues(inputs);
  return issues.length ? { status: "invalid", issues } : keepOrDropFigures(inputs);
}

/**
 * AUDIT-08 (D1158 ④): the one place MA-11's conditional claims are decided. Amounts are whole
 * cents, so the shown figures are exact here.
 * - `operatingLoss` → ✦ demo keep branch "a book loss does not by itself mean the product should
 *   be dropped" (else that sentence is left out).
 * - `hasAllocatedCost` → ✦ demo "the allocated cost is still incurred after dropping" (else "the
 *   operating profit equals the segment margin"); the outbound text states both cases by
 *   `allocatedFixedCost` and does not read this.
 */
export interface KeepOrDropClaims {
  /** The product's operating profit at full cost is below zero. */
  readonly operatingLoss: boolean;
  /** Some common fixed cost is allocated to the product. */
  readonly hasAllocatedCost: boolean;
}

export function keepOrDropClaims({ product }: KeepOrDropFigures): KeepOrDropClaims {
  return {
    operatingLoss: centsOf(product.operatingProfit) < 0n,
    hasAllocatedCost: centsOf(product.allocatedFixedCost) > 0n,
  };
}
