import { z } from "zod";
import { makeOrBuyFigures, type MakeOrBuyFigures } from "./make-or-buy-shown.ts";

// FAMA-21 (D959): the make-or-buy decision of MA-10 by relevant costs. A subpath export of its own
// (D814) holding the field rule and the pure calculation: the page calculates in the browser and
// the `makeOrBuy` interpret scope recomputes on the server with the same code.
export const makeOrBuyFields = [
  "requiredUnits",
  "directMaterials",
  "directLabor",
  "variableOverhead",
  "avoidableFixedCost",
  "allocatedFixedCost",
  "purchasePrice",
  "idleCapacityIncome",
] as const;
export type MakeOrBuyField = (typeof makeOrBuyFields)[number];
/** Eight fixed strings; there are no rows. */
export type MakeOrBuyInputs = Readonly<Record<MakeOrBuyField, string>>;

/** The one units field; every other field is an amount. */
export const isMakeOrBuyUnitsField = (field: MakeOrBuyField) => field === "requiredUnits";
/** Each kind's shape and upper bound (D959); the patterns refuse a minus sign. */
const rules = {
  units: { pattern: /^(?:0|[1-9]\d{0,9})$/u, limit: "1000000000" },
  amount: { pattern: /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u, limit: "1000000000000" },
} as const;

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(value: string, limit: string): boolean {
  const [integer = "", fraction = ""] = value.split(".");
  if (integer.length < limit.length) return false;
  return integer !== limit || /[1-9]/u.test(fraction);
}

export type MakeOrBuyIssueCode = "invalid_integer" | "invalid_decimal" | "too_large" | "zero_units";
export interface MakeOrBuyIssue {
  readonly field: MakeOrBuyField;
  readonly code: MakeOrBuyIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function makeOrBuyFieldIssue(
  field: MakeOrBuyField,
  value: unknown,
): MakeOrBuyIssueCode | undefined {
  const units = isMakeOrBuyUnitsField(field);
  const rule = units ? rules.units : rules.amount;
  if (typeof value !== "string" || !rule.pattern.test(value))
    return units ? "invalid_integer" : "invalid_decimal";
  if (units && value === "0") return "zero_units";
  return exceeds(value, rule.limit) ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form; there is no whole-set rule (D959). */
export function makeOrBuyIssues(inputs: MakeOrBuyInputs): MakeOrBuyIssue[] {
  return makeOrBuyFields.flatMap((field) => {
    const code = makeOrBuyFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
}

const text = z.string().max(40);
/** Exactly these eight fields, each by the rule above. A `result` sent along fails as unknown. */
export const makeOrBuyInputSchema = z
  .strictObject(
    Object.fromEntries(makeOrBuyFields.map((field) => [field, text])) as Record<
      MakeOrBuyField,
      typeof text
    >,
  )
  .superRefine((inputs, context) => {
    for (const { field, code } of makeOrBuyIssues(inputs))
      context.addIssue({ code: "custom", path: [field], message: code });
  });

export type MakeOrBuyResult =
  | MakeOrBuyFigures
  | { readonly status: "invalid"; readonly issues: readonly MakeOrBuyIssue[] };

/** The relevant costs of MA-10 and the decision, or the problems when a field breaks its rule. */
export function calculateMakeOrBuy(inputs: MakeOrBuyInputs): MakeOrBuyResult {
  const issues = makeOrBuyIssues(inputs);
  return issues.length ? { status: "invalid", issues } : makeOrBuyFigures(inputs);
}

export type {
  MakeOrBuyClaims,
  MakeOrBuyDecision,
  MakeOrBuyFigures,
  MakeOrBuyFullCostGap,
} from "./make-or-buy-shown.ts";
export { makeOrBuyClaims } from "./make-or-buy-shown.ts";
export { makeOrBuyExact, type MakeOrBuyExact } from "./make-or-buy-shown.ts";
