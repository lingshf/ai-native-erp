// FA-31 (FAMA-62, D1240): the non-monetary asset exchange sample shape. Amounts are yuan with at
// most two places, as text. The textbook layer cannot import contracts, so these mirror
// contracts/nonmonetary-exchange-fields.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** The fields every input has: the basis choice, C, F and T. */
interface NonmonetaryExchangeSampleCommon {
  readonly fairValueBasis: "yes" | "no";
  readonly carryingAmount: string;
  readonly fairValue: string;
  readonly fees: string;
}
/** Exactly the shown inputs: five keys without a boot, six with one. */
export type NonmonetaryExchangeSampleInputs =
  | (NonmonetaryExchangeSampleCommon & { readonly bootDirection: "none" })
  | (NonmonetaryExchangeSampleCommon & {
      readonly bootDirection: "paid" | "received";
      readonly boot: string;
    });

/** The two claims (D1240). */
export interface NonmonetaryExchangeSampleClaims {
  readonly basis: "fairValue" | "carryingAmount";
  readonly gainLoss: "gain" | "none" | "loss";
}
/** One basis's cost and signed gain. */
export interface NonmonetaryExchangeSampleMeasure {
  readonly cost: string;
  readonly gain: string;
}

/** The result's keys in its order, its entry preview and total aside. */
export interface NonmonetaryExchangeExpectation extends NonmonetaryExchangeSampleMeasure {
  readonly status: "calculated";
  readonly basis: NonmonetaryExchangeSampleClaims["basis"];
  readonly bootRatio: string;
  readonly alternative: NonmonetaryExchangeSampleMeasure | null;
  readonly claims: NonmonetaryExchangeSampleClaims;
}
/** One entry line as [account, side, amount], in the preview's order. */
export type NonmonetaryExchangeSampleLine = readonly [string, "debit" | "credit", string];

export interface NonmonetaryExchangeContrast {
  readonly inputs: NonmonetaryExchangeSampleInputs;
  readonly expected: NonmonetaryExchangeExpectation;
  /** The entry's total, which every contrast states (D1240 table). */
  readonly total: string;
}
export interface NonmonetaryExchangeScenario extends NonmonetaryExchangeContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The sample's entry preview, line by line. */
  readonly entries: readonly NonmonetaryExchangeSampleLine[];
}

/** A whole-set rule case: the inputs and the codes they break, in order. */
export interface NonmonetaryExchangeRuleCase {
  readonly inputs: NonmonetaryExchangeSampleInputs;
  readonly codes: readonly ("boot_ratio_at_least_25" | "carrying_cost_not_positive")[];
}
/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface NonmonetaryExchangeFieldErrorCase {
  readonly inputs: NonmonetaryExchangeSampleInputs;
  readonly issues: readonly string[];
}
