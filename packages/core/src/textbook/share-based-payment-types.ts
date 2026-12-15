// FA-29 (FAMA-58, D1217): the share-based payment sample shape. Amounts are yuan with at most two
// places, counts whole numbers, all as text. The textbook layer cannot import contracts, so these
// mirror contracts/share-based-payment-fields.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** The nine inputs; `left` has n entries and `expected` n − 1. */
export interface ShareBasedPaymentSampleInputs {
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

/** The two claims, one value each (D1217). */
export interface ShareBasedPaymentSampleClaims {
  readonly reversal: "none" | "some";
  readonly exercise: "none" | "partial" | "full";
}

/** One year of the vesting period, in the result's key order. */
export interface ShareBasedPaymentSampleYear {
  readonly year: number;
  readonly vesting: number;
  readonly cumulative: string;
  readonly expense: string;
}

/** The exercise entry, in the result's key order. */
export interface ShareBasedPaymentSampleExercise {
  readonly shares: string;
  readonly cash: string;
  readonly transfer: string;
  readonly shareCapital: string;
  readonly premium: string;
  readonly remaining: string;
}

/** Exactly the keys of the result, in its order. */
export interface ShareBasedPaymentExpectation {
  readonly status: "calculated";
  readonly years: readonly ShareBasedPaymentSampleYear[];
  readonly vested: number;
  readonly totalExpense: string;
  readonly exercise: ShareBasedPaymentSampleExercise | null;
  readonly claims: ShareBasedPaymentSampleClaims;
}
export interface ShareBasedPaymentContrast {
  readonly inputs: ShareBasedPaymentSampleInputs;
  readonly expected: ShareBasedPaymentExpectation;
}
export interface ShareBasedPaymentScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: ShareBasedPaymentSampleInputs;
  readonly expected: ShareBasedPaymentExpectation;
}

/** One field-error case: the changes and every issue they raise, in Tab order. */
export interface ShareBasedPaymentFieldErrorCase {
  readonly change: Partial<ShareBasedPaymentSampleInputs>;
  readonly issues: readonly string[];
}
