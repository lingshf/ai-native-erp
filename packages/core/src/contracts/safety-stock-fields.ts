import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-93 (D1348 ②): MA-43's field rules, shared by the page and the wire schema, written as
// MA-40's (project-sensitivity-fields.ts). Each field is judged on its own trimmed text of at most
// 20 characters with one range table. The orders, the two unit costs and the five probabilities
// take up to two places; the five demand levels are whole numbers ("80.0" is invalid). None takes
// a sign ("-0" is invalid). The two whole-set rules are the calculation's, in -calc.ts.

/** 100.00% in hundredths of a percent: the five probabilities must add up to exactly this. */
export const SAFETY_STOCK_PERCENT_UNITS = 10_000n;
/** 999,999.99 in cents: the upper bound of both unit costs. */
const MAX_UNIT_COST = 99_999_999n;

/** The orders and the two unit costs, in Tab order. */
export const safetyStockCostFields = [
  "ordersPerYear",
  "stockoutCostPerUnit",
  "carryingCostPerUnit",
] as const;
/** The five rows of the distribution, top to bottom: each demand level beside its probability. */
export const safetyStockLevels = [
  { demand: "demand1", probability: "probability1" },
  { demand: "demand2", probability: "probability2" },
  { demand: "demand3", probability: "probability3" },
  { demand: "demand4", probability: "probability4" },
  { demand: "demand5", probability: "probability5" },
] as const;
export type SafetyStockDemandField = (typeof safetyStockLevels)[number]["demand"];
export type SafetyStockProbabilityField = (typeof safetyStockLevels)[number]["probability"];
export type SafetyStockField =
  | (typeof safetyStockCostFields)[number]
  | SafetyStockDemandField
  | SafetyStockProbabilityField;

/** The thirteen fields in Tab order: the orders and costs, then each demand with its probability. */
export const safetyStockFields: readonly SafetyStockField[] = [
  ...safetyStockCostFields,
  ...safetyStockLevels.flatMap(({ demand, probability }) => [demand, probability]),
];

const costRanges: ReadonlyMap<SafetyStockField, readonly [bigint, bigint]> = new Map([
  ["ordersPerYear", [1n, 999_999n]],
  ["stockoutCostPerUnit", [0n, MAX_UNIT_COST]],
  ["carryingCostPerUnit", [0n, MAX_UNIT_COST]],
] as const);
const DEMAND_RANGE = [0n, 9_999_999n] as const;
const PROBABILITY_RANGE = [0n, SAFETY_STOCK_PERCENT_UNITS] as const;

/** A field's range: the orders and costs in cents, probabilities in 0.01%, demand levels whole. */
function rangeOf(field: SafetyStockField): readonly [bigint, bigint] {
  const range = costRanges.get(field);
  if (range) return range;
  return safetyStockFieldWhole(field) ? DEMAND_RANGE : PROBABILITY_RANGE;
}

/** The inputs as sent: exactly the thirteen keys, every value the typed text. */
export type SafetyStockInput = Readonly<Record<SafetyStockField, string>>;

export type SafetyStockFieldCode = "required" | "invalid" | "out_of_range";
export interface SafetyStockFieldIssue {
  readonly field: SafetyStockField;
  readonly code: SafetyStockFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const SAFETY_STOCK_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const safetyStockText = (value: string) => value.trim();

/** Whether a field is a whole number, so it takes no decimal point and a numeric keyboard. */
export function safetyStockFieldWhole(field: SafetyStockField): boolean {
  return safetyStockLevels.some(({ demand }) => demand === field);
}

/** No sign: "-0", "5%" and "1e3" are invalid; decimals take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole pieces, or hundredths (cents, or 0.01%). */
const units = (field: SafetyStockField, text: string) =>
  safetyStockFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function safetyStockFieldIssue(
  field: SafetyStockField,
  value: string | undefined,
): SafetyStockFieldCode | undefined {
  const text = safetyStockText(value ?? "");
  if (text === "") return "required";
  const pattern = safetyStockFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > SAFETY_STOCK_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = rangeOf(field);
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "90", "090" and " 090 " are one demand level. */
export const safetyStockFieldUnits = (field: SafetyStockField, value: string) =>
  units(field, safetyStockText(value));

const shown = (field: SafetyStockField, size: bigint) =>
  safetyStockFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: demand levels whole, the rest to two places. */
export const safetyStockFieldText = (field: SafetyStockField, value: string) =>
  shown(field, safetyStockFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "9999.99", or "0" and "9999999". */
export const safetyStockFieldRange = (field: SafetyStockField) =>
  rangeOf(field).map((size) => shown(field, size)) as [string, string];

/** Every problem of the thirteen fields, in Tab order. */
export function safetyStockFieldIssues(input: Partial<SafetyStockInput>): SafetyStockFieldIssue[] {
  return safetyStockFields.flatMap((field) => {
    const code = safetyStockFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** One row of a valid distribution: whole pieces and hundredths of a percent. */
export interface SafetyStockLevelUnits {
  readonly demand: bigint;
  readonly probability: bigint;
}
/** A valid input: the orders and costs in cents, the distribution row by row. */
export interface SafetyStockUnits {
  readonly ordersPerYear: bigint;
  readonly stockoutCostPerUnit: bigint;
  readonly carryingCostPerUnit: bigint;
  readonly levels: readonly SafetyStockLevelUnits[];
}

/** The input as whole units; only for input without field issues. */
export function safetyStockUnits(input: SafetyStockInput): SafetyStockUnits {
  const of = (field: SafetyStockField) => safetyStockFieldUnits(field, input[field]);
  return {
    ordersPerYear: of("ordersPerYear"),
    stockoutCostPerUnit: of("stockoutCostPerUnit"),
    carryingCostPerUnit: of("carryingCostPerUnit"),
    levels: safetyStockLevels.map(({ demand, probability }) => ({
      demand: of(demand),
      probability: of(probability),
    })),
  };
}
