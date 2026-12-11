import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";
import {
  type DilutionStepFigures,
  type EarningsPerShareBasis,
  type EarningsPerShareFigures,
  earningsPerShareShown,
  type PotentialShareId,
} from "./earnings-per-share-calc.ts";

// FAMA-46 (D1135): FA-23's basic and diluted earnings per share. A subpath export of its own
// (D814) holding the field rules and the pure calculation: the page calculates in the browser and
// the `earningsPerShare` interpret scope recomputes on the server with the same code. MA-15's
// amount rule (`jobCostingFieldIssue`, D1095) is called, never copied. The wire schema is
// earnings-per-share-schema.ts and the exact calculation -calc.ts. Rows have no names: they are
// O1, O2, C1 and C2.

export const MAX_SHARE_CHANGES = 4;
export const MAX_OPTIONS = 2;
export const MAX_CONVERTIBLES = 2;

/** Shares issued (positive) or bought back (negative) at the start of `month`, 1–12. */
export interface ShareChangeInput {
  readonly month: number;
  readonly shares: string;
}
export interface ShareOptionInput {
  readonly count: string;
  readonly exercisePrice: string;
  readonly averagePrice: string;
}
export interface ConvertibleBondInput {
  readonly interest: string;
  /** Percent, 0 to 100, at most two places. */
  readonly taxRate: string;
  readonly shares: string;
}
/** Every field as typed; amounts have at most two places, share counts are whole numbers. */
export interface EarningsPerShareInput {
  readonly profit: string;
  readonly preferredDividends: string;
  readonly openingShares: string;
  readonly changes: readonly ShareChangeInput[];
  readonly options: readonly ShareOptionInput[];
  readonly convertibles: readonly ConvertibleBondInput[];
}

export type EarningsPerShareFieldCode =
  | "required"
  | "invalid"
  | "too_large"
  | "out_of_range"
  | "shares_not_positive";
export type EarningsPerSharePath =
  | readonly ["profit" | "preferredDividends" | "openingShares"]
  | readonly ["changes", number]
  | readonly ["changes", number, keyof ShareChangeInput]
  | readonly ["options", number, keyof ShareOptionInput]
  | readonly ["convertibles", number, keyof ConvertibleBondInput];
export interface EarningsPerShareIssue {
  readonly path: EarningsPerSharePath;
  readonly code: EarningsPerShareFieldCode;
}

type Code = EarningsPerShareFieldCode | undefined;
/** 9,999,999,999 shares. */
const SHARES_MAX = 9_999_999_999n;
const WHOLE = /^-?\d+$/u;
const PERCENT = /^\d+(?:\.(\d+))?$/u;
const blank = (value: string) => value.trim() === "";
const size = (value: bigint) => (value < 0n ? -value : value);

/** An amount of `min` to 999,999,999.99 by MA-15's rule; `signed` allows the same below zero. */
function amountIssue(value: string, { signed = false, min = 0n } = {}): Code {
  if (blank(value)) return "required";
  const unsigned = signed ? value.replace(/^-(?=\d)/u, "") : value;
  const code = jobCostingFieldIssue("budgetedOverhead", unsigned);
  if (code === "invalid_decimal") return "invalid";
  if (code === "too_large") return code;
  if (code) return "out_of_range";
  return hundredths(unsigned) < min ? "out_of_range" : undefined;
}
const signedAmount = (value: string) => amountIssue(value, { signed: true });
const amount = (value: string) => amountIssue(value);
const price = (value: string) => amountIssue(value, { min: 1n });

/** A whole number of shares, 1 to 9,999,999,999; `signed` allows −9,999,999,999 to −1 as well. */
function sharesIssue(value: string, signed = false): Code {
  if (blank(value)) return "required";
  if (!WHOLE.test(value)) return "invalid";
  const shares = BigInt(value);
  if (shares === 0n || (!signed && shares < 0n)) return "out_of_range";
  return size(shares) > SHARES_MAX ? "too_large" : undefined;
}
const shareCount = (value: string) => sharesIssue(value);

/** A tax rate of 0 to 100 percent with at most two places. */
function taxRateIssue(value: string): Code {
  if (blank(value)) return "required";
  const match = PERCENT.exec(value);
  if (!match) return "invalid";
  const places = match[1]?.length ?? 0;
  return places > 2 || Number(value) > 100 ? "out_of_range" : undefined;
}

const monthIssue = (month: number): Code =>
  Number.isInteger(month) && month >= 1 && month <= 12 ? undefined : "out_of_range";

type Rules<Row> = { readonly [Field in keyof Row]: (value: Row[Field]) => Code };
const changeRules: Rules<ShareChangeInput> = {
  month: monthIssue,
  shares: (value) => sharesIssue(value, true),
};
const optionRules: Rules<ShareOptionInput> = {
  count: shareCount,
  exercisePrice: price,
  averagePrice: price,
};
const convertibleRules: Rules<ConvertibleBondInput> = {
  interest: amount,
  taxRate: taxRateIssue,
  shares: shareCount,
};

type RowList = "changes" | "options" | "convertibles";
/** Each row's fields by `rules`, in the order of the form. */
function rowIssues<Row extends object>(
  list: RowList,
  rows: readonly Row[],
  rules: Rules<Row>,
): EarningsPerShareIssue[] {
  return rows.flatMap((row, index) =>
    (Object.keys(rules) as (keyof Row & string)[]).flatMap((field) => {
      const code = rules[field](row[field]);
      return code ? [{ path: [list, index, field] as EarningsPerSharePath, code }] : [];
    }),
  );
}

/** Changes in month order, ties in input order, each with its index in the input. */
export function changesByMonth(changes: readonly ShareChangeInput[]) {
  return changes
    .map((change, index) => ({ ...change, index }))
    .sort((a, b) => a.month - b.month || a.index - b.index);
}

/** The change rows after which the running share count is 0 or below. */
function runningTotalIssues(input: EarningsPerShareInput): EarningsPerShareIssue[] {
  let running = BigInt(input.openingShares);
  const issues: EarningsPerShareIssue[] = [];
  for (const { shares, index } of changesByMonth(input.changes)) {
    running += BigInt(shares);
    if (running <= 0n) issues.push({ path: ["changes", index], code: "shares_not_positive" });
  }
  return issues;
}

/** Every field's problem, in the order of the form; the row counts are the schema's. */
export function earningsPerShareFieldIssues(input: EarningsPerShareInput): EarningsPerShareIssue[] {
  const head = [
    ["profit", signedAmount(input.profit)],
    ["preferredDividends", amount(input.preferredDividends)],
    ["openingShares", shareCount(input.openingShares)],
  ] as const;
  const found: EarningsPerShareIssue[] = head.flatMap(([field, code]) =>
    code ? [{ path: [field] as const, code }] : [],
  );
  const changes = rowIssues("changes", input.changes, changeRules);
  const sharesValid = !found.some(({ path }) => path[0] === "openingShares") && !changes.length;
  return [
    ...found,
    ...changes,
    ...(sharesValid ? runningTotalIssues(input) : []),
    ...rowIssues("options", input.options, optionRules),
    ...rowIssues("convertibles", input.convertibles, convertibleRules),
  ];
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface EarningsPerShareFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly EarningsPerShareIssue[];
}
export type EarningsPerShareResult = EarningsPerShareFigures | EarningsPerShareFieldProblems;

/** The input as cents and whole shares; only for input without field issues. */
export function earningsPerShareBasis(input: EarningsPerShareInput): EarningsPerShareBasis {
  return {
    profit: hundredths(input.profit),
    preferredDividends: hundredths(input.preferredDividends),
    openingShares: BigInt(input.openingShares),
    changes: changesByMonth(input.changes).map(({ month, shares }) => ({
      month,
      shares: BigInt(shares),
    })),
    options: input.options.map((option) => ({
      count: BigInt(option.count),
      exercisePrice: hundredths(option.exercisePrice),
      averagePrice: hundredths(option.averagePrice),
    })),
    convertibles: input.convertibles.map((bond) => ({
      interest: hundredths(bond.interest),
      // Hundredths of a percent: "25" is 2,500 and "12.5" is 1,250.
      taxRate: hundredths(bond.taxRate),
      shares: BigInt(bond.shares),
    })),
  };
}

/** FA-23's weighted shares, basic EPS and the dilution steps. */
export function calculateEarningsPerShare(input: EarningsPerShareInput): EarningsPerShareResult {
  const issues = earningsPerShareFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return earningsPerShareShown(earningsPerShareBasis(input));
}

/**
 * Every claim the interpretation may make, each from the exact figures (D1135 ⑤). AUDIT-02
 * (D1144): the page reads the same fields as ✦, so neither decides a claim again.
 * - `lossAntidilutive` → page `eps.lossNote`; ✦ "a loss makes every item antidilutive".
 * - `noPotentialOrdinaryShares` → page `eps.noPotential`; ✦ "there are no options or convertible
 *   bonds" (AUDIT-11, D1160), said instead of "no item is dilutive".
 * - `noneDilutive` → page `eps.noneDilutive`; ✦ "no item is dilutive".
 * - `noEffect` → page `eps.conclusion.noEffect` (from each step's `unchanged`); ✦ "leaves EPS
 *   unchanged". `antidilutive` → page `eps.conclusion.excluded`; ✦ "EPS rises" (D1157).
 */
export interface EarningsPerShareClaims {
  readonly basic: string;
  readonly weightedShares: string;
  readonly diluted: string;
  /** Options whose average price is above the exercise price: they enter the trials. */
  readonly entering: readonly PotentialShareId[];
  /** Options whose average price is not above the exercise price: left out of the calculation. */
  readonly outOfMoney: readonly PotentialShareId[];
  /** Items kept because EPS strictly fell, with the EPS after each; only these are dilutive. */
  readonly included: readonly { readonly id: PotentialShareId; readonly epsAfter: string }[];
  /** Items tried and left out because EPS rose. */
  readonly antidilutive: readonly PotentialShareId[];
  /** Items tried and left out because EPS stayed exactly the same: not antidilutive (IAS 33.5). */
  readonly noEffect: readonly PotentialShareId[];
  readonly dilutedBelowBasic: boolean;
  /**
   * No option or convertible bond at all, counted exactly from `steps` (an option at or below the
   * exercise price is still a step, with `ranked` false). Then `noneDilutive` is true as well.
   */
  readonly noPotentialOrdinaryShares: boolean;
  readonly noneDilutive: boolean;
  /** A loss with at least one item tried: every item that lessens the loss per share is out. */
  readonly lossAntidilutive: boolean;
}

/**
 * The claims for a calculated result: the page's figures, or the server context's `result`.
 * Nothing is calculated again and no rounded figure is compared: `ranked`, `included`,
 * `unchanged` and `loss` were each decided on the exact layer. Each kept item strictly lowers EPS,
 * so diluted EPS is below basic exactly when an item was kept.
 */
export function earningsPerShareClaims(
  result: Omit<EarningsPerShareFigures, "status">,
): EarningsPerShareClaims {
  const { steps } = result;
  const ids = (keep: (step: DilutionStepFigures) => boolean) =>
    steps.filter(keep).map(({ id }) => id);
  const included = steps.flatMap(({ id, included, epsAfter }) =>
    included && epsAfter ? [{ id, epsAfter }] : [],
  );
  return {
    basic: result.basic,
    weightedShares: result.weightedShares,
    diluted: result.diluted,
    entering: ids(({ id, ranked }) => ranked && id.startsWith("O")),
    outOfMoney: ids(({ ranked }) => !ranked),
    included,
    antidilutive: ids(({ ranked, included, unchanged }) => ranked && !included && !unchanged),
    noEffect: ids(({ ranked, unchanged }) => ranked && unchanged),
    dilutedBelowBasic: included.length > 0,
    noPotentialOrdinaryShares: steps.length === 0,
    noneDilutive: included.length === 0,
    lossAntidilutive: result.loss && steps.some(({ ranked }) => ranked),
  };
}

export {
  type DilutionStepFigures,
  type EarningsPerShareBasis,
  type EarningsPerShareExact,
  type EarningsPerShareFigures,
  type PotentialShareId,
  below,
  earningsPerShareExact,
  earningsPerShareShown,
} from "./earnings-per-share-calc.ts";
