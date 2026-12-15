// MA-25 (FAMA-60, D1232): the credit policy sample shape. Every value is a decimal string with at
// most two places; amounts are yuan, rates the percent itself and the collection period whole days.
// The textbook layer cannot import contracts, so these mirror contracts/credit-policy*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** One plan's six inputs in Tab order. */
export interface CreditPolicySamplePlan {
  readonly sales: string;
  readonly collectionDays: string;
  readonly badDebtRate: string;
  readonly discountRate: string;
  readonly discountShare: string;
  readonly collectionCost: string;
}
/** The shared rates, then each plan. */
export interface CreditPolicySampleInputs {
  readonly variableCostRate: string;
  readonly capitalCostRate: string;
  readonly current: CreditPolicySamplePlan;
  readonly proposed: CreditPolicySamplePlan;
}
/** Some shared rates and some fields of either plan. */
export interface CreditPolicySampleChange {
  readonly variableCostRate?: string;
  readonly capitalCostRate?: string;
  readonly current?: Partial<CreditPolicySamplePlan>;
  readonly proposed?: Partial<CreditPolicySamplePlan>;
}

/** One column of the comparison table, in its row order. */
export interface CreditPolicySampleColumn {
  readonly contribution: string;
  readonly interest: string;
  readonly badDebts: string;
  readonly discountCost: string;
  readonly collectionCost: string;
  readonly result: string;
}
/** Exactly the keys of the result, in its order (D1232 ④). */
export interface CreditPolicyExpectation {
  readonly status: "calculated";
  readonly current: CreditPolicySampleColumn;
  readonly proposed: CreditPolicySampleColumn;
  readonly delta: CreditPolicySampleColumn;
  readonly claims: { readonly decision: "adopt" | "indifferent" | "keep" };
}
export interface CreditPolicyContrast {
  readonly inputs: CreditPolicySampleInputs;
  readonly expected: CreditPolicyExpectation;
}
export interface CreditPolicyScenario extends CreditPolicyContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error case: the change and every issue it raises (`path code`), in Tab order. */
export interface CreditPolicyFieldErrorCase {
  readonly change: CreditPolicySampleChange;
  readonly issues: readonly string[];
}
