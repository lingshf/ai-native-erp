import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-90 (D1340): FA-44's field rules, shared by the page and the wire schema, written as
// MA-40's (project-sensitivity-fields.ts). Nine required fields: the method is a choice,
// "expectedValue" by default; the eight numbers are judged each on its own trimmed text of at
// most 20 characters with one range table. No number takes a sign ("-0" is invalid). Amounts
// are typed with at most two places and kept in cents; probabilities are typed as a percentage
// of at most two places and kept in hundredths of a percent ("30" → 3,000). Every number may be
// zero. The two whole-set rules are the calculation's, in -calc.ts.

/** 999,999,999.99 in cents. */
export const VARIABLE_CONSIDERATION_MAX_AMOUNT = 99_999_999_999n;
/** 100.00% in hundredths of a percent: a probability's bound and the probabilities' sum. */
export const VARIABLE_CONSIDERATION_PERCENT = 10_000n;

/** The two estimation methods, as the user chooses one; the page does not judge it. */
export const variableConsiderationMethods = ["expectedValue", "mostLikely"] as const;
export type VariableConsiderationMethod = (typeof variableConsiderationMethods)[number];
/** The choice the page starts with. */
export const VARIABLE_CONSIDERATION_DEFAULT_METHOD: VariableConsiderationMethod = "expectedValue";

const amount = [0n, VARIABLE_CONSIDERATION_MAX_AMOUNT] as const;
const probability = [0n, VARIABLE_CONSIDERATION_PERCENT] as const;
/** Each number's range in its own units (cents or hundredths of a percent), in Tab order. */
const ranges = {
  fixedConsideration: amount,
  amount1: amount,
  probability1: probability,
  amount2: amount,
  probability2: probability,
  amount3: amount,
  probability3: probability,
  constraintAmount: amount,
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type VariableConsiderationNumberField = keyof typeof ranges;
export type VariableConsiderationField = "method" | VariableConsiderationNumberField;
/** The eight numbers in the page's Tab order. */
export const variableConsiderationNumberFields = Object.keys(
  ranges,
) as VariableConsiderationNumberField[];
/** The nine fields in the page's Tab order: the method sits between the outcomes and the limit. */
export const variableConsiderationFields: readonly VariableConsiderationField[] = [
  ...variableConsiderationNumberFields.slice(0, -1),
  "method",
  "constraintAmount",
];
/** The three outcomes' fields, outcome 1 first. */
export const variableConsiderationOutcomes = [
  { amount: "amount1", probability: "probability1" },
  { amount: "amount2", probability: "probability2" },
  { amount: "amount3", probability: "probability3" },
] as const satisfies readonly {
  amount: VariableConsiderationNumberField;
  probability: VariableConsiderationNumberField;
}[];

/** The inputs as sent: exactly the nine keys, every value the typed text. */
export type VariableConsiderationInput = Readonly<
  { method: string } & Record<VariableConsiderationNumberField, string>
>;

export type VariableConsiderationFieldCode = "required" | "invalid" | "out_of_range";
export interface VariableConsiderationFieldIssue {
  readonly field: VariableConsiderationField;
  readonly code: VariableConsiderationFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const VARIABLE_CONSIDERATION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const variableConsiderationText = (value: string) => value.trim();

/** No sign and up to two places: "-0", "25%", "100,000" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

const isMethod = (text: string): text is VariableConsiderationMethod =>
  (variableConsiderationMethods as readonly string[]).includes(text);

/** One field on its own: required, well formed and within its range. */
export function variableConsiderationFieldIssue(
  field: VariableConsiderationField,
  value: string | undefined,
): VariableConsiderationFieldCode | undefined {
  const text = variableConsiderationText(value ?? "");
  if (text === "") return "required";
  if (field === "method") return isMethod(text) ? undefined : "invalid";
  if (text.length > VARIABLE_CONSIDERATION_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const [lower, upper] = ranges[field];
  const size = hundredths(text);
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid number in hundredths: "100000", "100000.00" and "0100000" are one amount. */
export const variableConsiderationFieldUnits = (value: string) =>
  hundredths(variableConsiderationText(value));

/** A valid number as the page echoes it, to two places. */
export const variableConsiderationFieldText = (value: string) =>
  fixed(variableConsiderationFieldUnits(value), 2);

/** A number's bounds as the page states them, e.g. "0.00" and "100.00". */
export const variableConsiderationFieldRange = (field: VariableConsiderationNumberField) =>
  ranges[field].map((bound) => fixed(bound, 2)) as [string, string];

/** Every problem of the nine fields, in Tab order. */
export function variableConsiderationFieldIssues(
  input: Partial<Record<VariableConsiderationField, string>>,
): VariableConsiderationFieldIssue[] {
  return variableConsiderationFields.flatMap((field) => {
    const code = variableConsiderationFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: the method, amounts in cents and probabilities in hundredths of a percent. */
export type VariableConsiderationUnits = Readonly<
  { method: VariableConsiderationMethod } & Record<VariableConsiderationNumberField, bigint>
>;

/** The input in whole units; only for input without field issues. */
export function variableConsiderationUnits(
  input: VariableConsiderationInput,
): VariableConsiderationUnits {
  const numbers = Object.fromEntries(
    variableConsiderationNumberFields.map((field) => [
      field,
      variableConsiderationFieldUnits(input[field]),
    ]),
  ) as Record<VariableConsiderationNumberField, bigint>;
  const method = variableConsiderationText(input.method) as VariableConsiderationMethod;
  return { method, ...numbers };
}
