import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-82 (D1321 ②): FA-40's field rules, shared by the page and the wire schema. The principal
// market is a choice of exactly `none`, `A` or `B`, as FA-39's combination type is. The six
// amounts are each judged on their own trimmed text of at most 20 characters with one range
// table, as FA-39's are: decimals of at most two places without a sign ("-0" is invalid). All
// seven fields are always required. The two whole-set rules are the calculation's, in -calc.ts.

/** 999,999,999.99 in cents, FA-14's amount bound. */
const MAX_AMOUNT = 99_999_999_999n;

/** Each amount field's range in cents, in Tab order: market A's three, then market B's. */
const ranges = {
  priceA: [1n, MAX_AMOUNT],
  transactionCostA: [0n, MAX_AMOUNT],
  transportCostA: [0n, MAX_AMOUNT],
  priceB: [1n, MAX_AMOUNT],
  transactionCostB: [0n, MAX_AMOUNT],
  transportCostB: [0n, MAX_AMOUNT],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type FairValueMeasurementAmountField = keyof typeof ranges;
/** The six amount fields in Tab order. */
export const fairValueMeasurementAmountFields = Object.keys(
  ranges,
) as FairValueMeasurementAmountField[];
export type FairValueMeasurementField = "principalMarket" | FairValueMeasurementAmountField;
/** The seven fields in the page's Tab order: the principal market, then the amounts. */
export const fairValueMeasurementFields: readonly FairValueMeasurementField[] = [
  "principalMarket",
  ...fairValueMeasurementAmountFields,
];
/** The inputs as sent: exactly the seven keys, every value the typed or chosen text. */
export type FairValueMeasurementInput = Readonly<Record<FairValueMeasurementField, string>>;

/** The two markets compared. */
export const fairValueMeasurementMarkets = ["A", "B"] as const;
export type FairValueMeasurementMarket = (typeof fairValueMeasurementMarkets)[number];
/** The market compared with the given one. */
export const fairValueMeasurementOtherMarket = (
  market: FairValueMeasurementMarket,
): FairValueMeasurementMarket => (market === "A" ? "B" : "A");
/** The principal market's choices; the page's choice starts at `none`. */
export const fairValueMeasurementPrincipalMarkets = [
  "none",
  ...fairValueMeasurementMarkets,
] as const;
export type FairValueMeasurementPrincipalMarket =
  (typeof fairValueMeasurementPrincipalMarkets)[number];

export type FairValueMeasurementFieldCode = "required" | "invalid" | "out_of_range";
export interface FairValueMeasurementFieldIssue {
  readonly field: FairValueMeasurementField;
  readonly code: FairValueMeasurementFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const FAIR_VALUE_MEASUREMENT_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const fairValueMeasurementText = (value: string) => value.trim();

/** No sign and up to two places: "-0", "2元" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

const isPrincipalMarket = (value: string): value is FairValueMeasurementPrincipalMarket =>
  (fairValueMeasurementPrincipalMarkets as readonly string[]).includes(value);

function principalMarketIssue(value: string): FairValueMeasurementFieldCode | undefined {
  if (value === "") return "required";
  return isPrincipalMarket(value) ? undefined : "invalid";
}

function amountIssue(
  field: FairValueMeasurementAmountField,
  value: string,
): FairValueMeasurementFieldCode | undefined {
  const text = fairValueMeasurementText(value);
  if (text === "") return "required";
  if (text.length > FAIR_VALUE_MEASUREMENT_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const cents = hundredths(text);
  const [lower, upper] = ranges[field];
  return cents < lower || cents > upper ? "out_of_range" : undefined;
}

/** One field on its own: required, well formed and within its range. */
export function fairValueMeasurementFieldIssue(
  field: FairValueMeasurementField,
  value: string | undefined,
): FairValueMeasurementFieldCode | undefined {
  if (field === "principalMarket") return principalMarketIssue(value ?? "");
  return amountIssue(field, value ?? "");
}

/** A valid amount field in cents: "26.0", "026" and "26" are one price. */
export const fairValueMeasurementFieldCents = (value: string) =>
  hundredths(fairValueMeasurementText(value));

/** A valid field as the page echoes it: amounts to two places, the principal market as chosen. */
export function fairValueMeasurementFieldText(field: FairValueMeasurementField, value: string) {
  return field === "principalMarket" ? value : fixed(fairValueMeasurementFieldCents(value), 2);
}

/** An amount field's bounds as the page states them, e.g. "0.01" and "999999999.99". */
export const fairValueMeasurementFieldRange = (field: FairValueMeasurementAmountField) =>
  ranges[field].map((cents) => fixed(cents, 2)) as [string, string];

/** Every problem of the seven fields, in Tab order. */
export function fairValueMeasurementFieldIssues(
  input: Partial<FairValueMeasurementInput>,
): FairValueMeasurementFieldIssue[] {
  return fairValueMeasurementFields.flatMap((field) => {
    const code = fairValueMeasurementFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** One market's three amounts in cents. */
export interface FairValueMeasurementMarketCents {
  readonly price: bigint;
  readonly transactionCost: bigint;
  readonly transportCost: bigint;
}
/** A valid input: the principal market and each market's amounts in cents. */
export interface FairValueMeasurementUnits {
  readonly principalMarket: FairValueMeasurementPrincipalMarket;
  readonly markets: Readonly<Record<FairValueMeasurementMarket, FairValueMeasurementMarketCents>>;
}

const marketCents = (
  input: FairValueMeasurementInput,
  market: FairValueMeasurementMarket,
): FairValueMeasurementMarketCents => ({
  price: fairValueMeasurementFieldCents(input[`price${market}`]),
  transactionCost: fairValueMeasurementFieldCents(input[`transactionCost${market}`]),
  transportCost: fairValueMeasurementFieldCents(input[`transportCost${market}`]),
});

/** The input as whole cents; only for input without field issues. */
export function fairValueMeasurementUnits(
  input: FairValueMeasurementInput,
): FairValueMeasurementUnits {
  return {
    principalMarket: input.principalMarket as FairValueMeasurementPrincipalMarket,
    markets: { A: marketCents(input, "A"), B: marketCents(input, "B") },
  };
}
