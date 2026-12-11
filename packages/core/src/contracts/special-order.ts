import { z } from "zod";
import { cents, specialOrderFigures, type SpecialOrderFigures } from "./special-order-shown.ts";

// FAMA-19 (D945): the special order decision of MA-9 by incremental analysis. A subpath export of
// its own (D814) holding the one input rule and the pure calculation: the page calculates in the
// browser and the `specialOrder` interpret scope recomputes on the server with the same code.
export const specialOrderFields = [
  "capacityUnits",
  "regularUnits",
  "regularPrice",
  "unitVariableCost",
  "fixedCost",
  "orderUnits",
  "orderPrice",
  "specificFixedCost",
] as const;
export type SpecialOrderField = (typeof specialOrderFields)[number];
/** Eight fixed strings; there are no rows. */
export type SpecialOrderInputs = Readonly<Record<SpecialOrderField, string>>;

type FieldKind = "units" | "amount";
const unitFields: ReadonlySet<SpecialOrderField> = new Set([
  "capacityUnits",
  "regularUnits",
  "orderUnits",
]);
const kindOf = (field: SpecialOrderField): FieldKind =>
  unitFields.has(field) ? "units" : "amount";
/** Each kind's shape and upper bound (D945 ③); the patterns refuse a minus sign. */
const rules: Record<FieldKind, { pattern: RegExp; limit: string }> = {
  units: { pattern: /^(?:0|[1-9]\d{0,9})$/u, limit: "1000000000" },
  amount: { pattern: /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u, limit: "1000000000000" },
};

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(value: string, limit: string): boolean {
  const [integer = "", fraction = ""] = value.split(".");
  if (integer.length < limit.length) return false;
  return integer !== limit || /[1-9]/u.test(fraction);
}

export type SpecialOrderFieldCode = "invalid_integer" | "invalid_decimal" | "too_large";
export type SpecialOrderIssueCode =
  | SpecialOrderFieldCode
  | "regular_exceeds_capacity"
  | "zero_order_units"
  | "order_exceeds_capacity";
export interface SpecialOrderIssue {
  readonly field: SpecialOrderField;
  readonly code: SpecialOrderIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function specialOrderFieldIssue(
  field: SpecialOrderField,
  value: unknown,
): SpecialOrderFieldCode | undefined {
  const kind = kindOf(field);
  const rule = rules[kind];
  if (typeof value !== "string" || !rule.pattern.test(value))
    return kind === "units" ? "invalid_integer" : "invalid_decimal";
  return exceeds(value, rule.limit) ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form. */
export function specialOrderFieldIssues(inputs: SpecialOrderInputs): SpecialOrderIssue[] {
  return specialOrderFields.flatMap((field) => {
    const code = specialOrderFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
}

/** The three whole-set rules of well-formed inputs; only the calculation runs these (D945 ⑥). */
function wholeSetIssues(inputs: SpecialOrderInputs): SpecialOrderIssue[] {
  const capacity = BigInt(inputs.capacityUnits);
  const order = BigInt(inputs.orderUnits);
  const issues: SpecialOrderIssue[] = [];
  if (BigInt(inputs.regularUnits) > capacity)
    issues.push({ field: "regularUnits", code: "regular_exceeds_capacity" });
  if (order === 0n) issues.push({ field: "orderUnits", code: "zero_order_units" });
  if (order > capacity) issues.push({ field: "orderUnits", code: "order_exceeds_capacity" });
  return issues;
}

/** The field problems, then the whole-set rules once every field is well-formed. */
export function specialOrderIssues(inputs: SpecialOrderInputs): SpecialOrderIssue[] {
  const fields = specialOrderFieldIssues(inputs);
  return fields.length ? fields : wholeSetIssues(inputs);
}

const text = z.string().max(40);
/**
 * Exactly these eight fields, each by the rule above; the whole-set rules are the calculation's
 * (D945 ⑥). A `result` sent along is an unknown key and fails.
 */
export const specialOrderInputSchema = z
  .strictObject(
    Object.fromEntries(specialOrderFields.map((field) => [field, text])) as Record<
      SpecialOrderField,
      typeof text
    >,
  )
  .superRefine((inputs, context) => {
    for (const { field, code } of specialOrderFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [field], message: code });
  });

export type SpecialOrderResult =
  | SpecialOrderFigures
  | { readonly status: "invalid"; readonly issues: readonly SpecialOrderIssue[] };

/** The incremental analysis of MA-9 and its decision, or the problems when an input breaks a rule. */
export function calculateSpecialOrder(inputs: SpecialOrderInputs): SpecialOrderResult {
  const issues = specialOrderIssues(inputs);
  return issues.length ? { status: "invalid", issues } : specialOrderFigures(inputs);
}

export type { SpecialOrderDecision, SpecialOrderFigures } from "./special-order-shown.ts";
export { specialOrderExact, type Ratio, type SpecialOrderExact } from "./special-order-shown.ts";

/**
 * AUDIT-02 (D1144): the one place MA-9's conditional claims are decided; the page and ✦ both read
 * these fields and never compare the figures themselves.
 * - `withinCapacity` → page `specialOrder.spare` (else `.displaced`); ✦ demo "no opportunity cost"
 *   (else the displaced sentence).
 * - `negativeOpportunity` → page `specialOrder.negativeOpportunity`; ✦ scope claim "the displaced
 *   regular sales were themselves loss-making"; ✦ demo "displacing them reduces the loss".
 * - `zeroOpportunity` (AUDIT-08, D1158 ④) → ✦ demo "the opportunity cost is 0.00 and does not
 *   affect the decision"; the scope claim does not read it, so the outbound text is unchanged.
 * Only when sales are displaced does the opportunity cost split three ways: above 0 (✦ demo "decides
 * the case"), `zeroOpportunity` or `negativeOpportunity`.
 */
export interface SpecialOrderClaims {
  /** No regular sales are displaced. */
  readonly withinCapacity: boolean;
  /** The opportunity cost is below zero: the displaced sales lost money. */
  readonly negativeOpportunity: boolean;
  /** Sales are displaced, but they earned no contribution margin: the opportunity cost is 0. */
  readonly zeroOpportunity: boolean;
  /**
   * AUDIT-12 (D1161) MA9-6: the order's revenue against its variable cost (the order price
   * against the unit variable cost) → ✦ demo closing sentence; `below` never says reject.
   */
  readonly priceVsVariableCost: "above" | "equal" | "below";
}

function comparison(left: bigint, right: bigint): SpecialOrderClaims["priceVsVariableCost"] {
  if (left > right) return "above";
  return left === right ? "equal" : "below";
}

/** Units are whole and amounts are whole cents, so the shown figures are exact here. */
export function specialOrderClaims(result: SpecialOrderFigures): SpecialOrderClaims {
  const withinCapacity = BigInt(result.displacedUnits) === 0n;
  const opportunity = cents(result.incremental.opportunityCost);
  return {
    withinCapacity,
    negativeOpportunity: opportunity < 0n,
    zeroOpportunity: !withinCapacity && opportunity === 0n,
    priceVsVariableCost: comparison(
      cents(result.incremental.revenue),
      cents(result.incremental.variableCost),
    ),
  };
}
