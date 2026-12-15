import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-58 (D1217 ①): FA-29's field rules, shared by the page and the wire schema. Every field is
// required and judged on its trimmed text of at most 20 characters; amounts are yuan with at most
// two decimals, counts are whole numbers. The year rows exist only for a valid n: `left` has n
// entries and `expected` n − 1. The five cross-field rules are judged only when every field they
// involve is valid on its own.

/** The nine inputs as typed; `left[k − 1]` is L_k and `expected[k − 1]` is P_k. */
export interface ShareBasedPaymentInput {
  readonly fairValue: string;
  readonly optionsPerPerson: string;
  readonly grantees: string;
  readonly vestingYears: string;
  readonly left: readonly string[];
  readonly expected: readonly string[];
  readonly exercisePrice: string;
  readonly parValue: string;
  readonly exercisedPersons: string;
}
export type ShareBasedPaymentYearField = "left" | "expected";
export type ShareBasedPaymentScalarField = Exclude<
  keyof ShareBasedPaymentInput,
  ShareBasedPaymentYearField
>;

export type ShareBasedPaymentFieldCode =
  | "required"
  | "invalid"
  | "out_of_range"
  | "above_grantees"
  | "left_decreasing"
  | "expected_below_left"
  | "exercised_over_vested"
  | "premium_negative";
export type ShareBasedPaymentIssuePath =
  | readonly [ShareBasedPaymentScalarField]
  | readonly [ShareBasedPaymentYearField, number];
export interface ShareBasedPaymentIssue {
  readonly path: ShareBasedPaymentIssuePath;
  readonly code: ShareBasedPaymentFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const SHARE_BASED_PAYMENT_MAX_TEXT = 20;
export const MAX_VESTING_YEARS = 5;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const shareBasedPaymentText = (value: string) => value.trim();

type Kind = "amount" | "count";
type Rule = readonly [Kind, bigint, bigint];
const MAX_PERSONS = 10_000n;
/** Each scalar field's kind and range (amounts in cents), in Tab order around the year rows. */
const scalarRules: Readonly<Record<ShareBasedPaymentScalarField, Rule>> = {
  fairValue: ["amount", 1n, 9_999_999n],
  optionsPerPerson: ["count", 1n, 100_000n],
  grantees: ["count", 1n, MAX_PERSONS],
  vestingYears: ["count", 1n, BigInt(MAX_VESTING_YEARS)],
  exercisePrice: ["amount", 0n, 9_999_999n],
  parValue: ["amount", 1n, 10_000n],
  exercisedPersons: ["count", 0n, MAX_PERSONS],
};
const yearRule: Rule = ["count", 0n, MAX_PERSONS];
const grantFields = ["fairValue", "optionsPerPerson", "grantees", "vestingYears"] as const;
const exerciseFields = ["exercisePrice", "parValue", "exercisedPersons"] as const;

/** A sign parses so that −1 reads as out of range; a count never has a decimal point. */
const patterns: Readonly<Record<Kind, RegExp>> = {
  amount: /^-?\d+(?:\.\d{1,2})?$/u,
  count: /^-?\d+$/u,
};
const parseUnits = (kind: Kind, text: string) =>
  kind === "amount" ? hundredths(text) : BigInt(text);

type Code = ShareBasedPaymentFieldCode | undefined;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
function ownIssue([kind, low, high]: Rule, value: string): Code {
  const text = shareBasedPaymentText(value);
  if (text === "") return "required";
  if (text.length > SHARE_BASED_PAYMENT_MAX_TEXT || !patterns[kind].test(text)) return "invalid";
  const units = parseUnits(kind, text);
  return units < low || units > high ? "out_of_range" : undefined;
}

/** The field's value when it is valid on its own, else undefined. */
const validValue = (rule: Rule, value: string | undefined) =>
  value === undefined || ownIssue(rule, value) ? undefined : parseUnits(rule[0], value.trim());
const scalar = (input: ShareBasedPaymentInput, field: ShareBasedPaymentScalarField) =>
  validValue(scalarRules[field], input[field]);

/** n when it is valid on its own; the year rows exist only then. */
export function shareBasedPaymentYears(input: Pick<ShareBasedPaymentInput, "vestingYears">) {
  const years = validValue(scalarRules.vestingYears, input.vestingYears);
  return years === undefined ? undefined : Number(years);
}

const isOver = (value: bigint | undefined, limit: bigint | undefined) =>
  value !== undefined && limit !== undefined && value > limit;
const isBelow = (value: bigint | undefined, floor: bigint | undefined) =>
  value !== undefined && floor !== undefined && value < floor;

/** L_k's problem: its own, then above_grantees, then left_decreasing. */
function leftIssue(input: ShareBasedPaymentInput, at: number, grantees?: bigint): Code {
  const own = ownIssue(yearRule, input.left[at] ?? "");
  if (own) return own;
  const left = validValue(yearRule, input.left[at]);
  if (isOver(left, grantees)) return "above_grantees";
  const prior = at > 0 ? validValue(yearRule, input.left[at - 1]) : undefined;
  return isBelow(left, prior) ? "left_decreasing" : undefined;
}

/** P_k's problem: its own, then above_grantees, then expected_below_left. */
function expectedIssue(input: ShareBasedPaymentInput, at: number, grantees?: bigint): Code {
  const own = ownIssue(yearRule, input.expected[at] ?? "");
  if (own) return own;
  const expected = validValue(yearRule, input.expected[at]);
  if (isOver(expected, grantees)) return "above_grantees";
  return isBelow(expected, validValue(yearRule, input.left[at]))
    ? "expected_below_left"
    : undefined;
}

/** Each year row's issues in Tab order: L_1, P_1, …, L_n. */
function yearIssues(input: ShareBasedPaymentInput, years: number): ShareBasedPaymentIssue[] {
  const grantees = scalar(input, "grantees");
  return Array.from({ length: years }, (_, at) => {
    const codes: [ShareBasedPaymentYearField, Code][] = [["left", leftIssue(input, at, grantees)]];
    if (at < years - 1) codes.push(["expected", expectedIssue(input, at, grantees)]);
    return codes.flatMap(([field, code]): ShareBasedPaymentIssue[] =>
      code ? [{ path: [field, at], code }] : [],
    );
  }).flat();
}

/** M > G − L_n, judged only when M, G, n and L_n are valid on their own. */
function exercisedOverVested(input: ShareBasedPaymentInput, years: number | undefined): Code {
  if (years === undefined) return undefined;
  const grantees = scalar(input, "grantees");
  const left = validValue(yearRule, input.left[years - 1]);
  const vested = grantees === undefined || left === undefined ? undefined : grantees - left;
  return isOver(scalar(input, "exercisedPersons"), vested) ? "exercised_over_vested" : undefined;
}

/** M > 0 and X + FV < par, judged only when all four are valid on their own. */
function premiumNegative(input: ShareBasedPaymentInput): Code {
  const persons = scalar(input, "exercisedPersons");
  const price = scalar(input, "exercisePrice");
  const fairValue = scalar(input, "fairValue");
  if (!persons || price === undefined || fairValue === undefined) return undefined;
  return isBelow(price + fairValue, scalar(input, "parValue")) ? "premium_negative" : undefined;
}

/** One scalar field's problem: its own, else its cross-field rule. */
function scalarIssue(
  input: ShareBasedPaymentInput,
  field: ShareBasedPaymentScalarField,
  years: number | undefined,
): ShareBasedPaymentIssue[] {
  const own = ownIssue(scalarRules[field], input[field]);
  let code: Code = own;
  if (!own && field === "exercisedPersons") code = exercisedOverVested(input, years);
  if (!own && field === "parValue") code = premiumNegative(input);
  return code ? [{ path: [field], code }] : [];
}

/** Every field's problem in Tab order: FV, Q, G, n, the year rows (only for a valid n), X, par, M. */
export function shareBasedPaymentFieldIssues(
  input: ShareBasedPaymentInput,
): ShareBasedPaymentIssue[] {
  const years = shareBasedPaymentYears(input);
  const issuesOf = (field: ShareBasedPaymentScalarField) => scalarIssue(input, field, years);
  return [
    ...grantFields.flatMap(issuesOf),
    ...(years === undefined ? [] : yearIssues(input, years)),
    ...exerciseFields.flatMap(issuesOf),
  ];
}

/** A valid input in whole cents and whole counts. */
export interface ShareBasedPaymentUnits {
  readonly fairValue: bigint;
  readonly optionsPerPerson: bigint;
  readonly grantees: bigint;
  readonly vestingYears: number;
  readonly left: readonly bigint[];
  readonly expected: readonly bigint[];
  readonly exercisePrice: bigint;
  readonly parValue: bigint;
  readonly exercisedPersons: bigint;
}

const unitOf = (input: ShareBasedPaymentInput, field: ShareBasedPaymentScalarField) =>
  parseUnits(scalarRules[field][0], shareBasedPaymentText(input[field]));
const counts = (values: readonly string[]) => values.map((value) => BigInt(value.trim()));

/** The input as units; only for input without field issues. */
export function shareBasedPaymentUnits(input: ShareBasedPaymentInput): ShareBasedPaymentUnits {
  const years = Number(unitOf(input, "vestingYears"));
  return {
    fairValue: unitOf(input, "fairValue"),
    optionsPerPerson: unitOf(input, "optionsPerPerson"),
    grantees: unitOf(input, "grantees"),
    vestingYears: years,
    left: counts(input.left.slice(0, years)),
    expected: counts(input.expected.slice(0, years - 1)),
    exercisePrice: unitOf(input, "exercisePrice"),
    parValue: unitOf(input, "parValue"),
    exercisedPersons: unitOf(input, "exercisedPersons"),
  };
}
