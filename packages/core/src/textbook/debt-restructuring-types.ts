// FA-30 (FAMA-59, D1225): the debt restructuring sample shape. Amounts are yuan with at most two
// places, the share count a whole number, all as text. The textbook layer cannot import
// contracts, so these mirror contracts/debt-restructuring-fields.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** B, A, F and T, which both methods share. */
interface DebtRestructuringSampleClaim {
  readonly balance: string;
  readonly allowance: string;
  readonly fairValue: string;
  readonly fees: string;
}
/** The debtor settles with inventory of carrying amount K. */
export interface DebtRestructuringSampleAsset extends DebtRestructuringSampleClaim {
  readonly method: "asset";
  readonly inventoryCarrying: string;
}
/** The debt becomes N shares of par P at fair value S each. */
export interface DebtRestructuringSampleEquity extends DebtRestructuringSampleClaim {
  readonly method: "equity";
  readonly shares: string;
  readonly parValue: string;
  readonly sharePrice: string;
}
/** Exactly the chosen method's inputs. */
export type DebtRestructuringSampleInputs =
  | DebtRestructuringSampleAsset
  | DebtRestructuringSampleEquity;

/** The two claims, one value each (D1225). */
export interface DebtRestructuringSampleClaims {
  readonly creditor: "loss" | "none" | "gain";
  readonly debtor: "gain" | "none" | "loss";
}
/** The debtor's figures: the gain alone (asset), or with the shares issued (equity). */
export type DebtRestructuringSampleDebtor =
  | { readonly gain: string }
  | {
      readonly fairValue: string;
      readonly shareCapital: string;
      readonly premium: string;
      readonly gain: string;
    };

/** The result's keys in its order, its entry previews aside. */
export interface DebtRestructuringExpectation {
  readonly status: "calculated";
  readonly method: "asset" | "equity";
  readonly creditor: { readonly carrying: string; readonly cost: string; readonly gain: string };
  readonly debtor: DebtRestructuringSampleDebtor;
  readonly claims: DebtRestructuringSampleClaims;
}
/** One entry line as [account, side, amount], in the preview's order. */
export type DebtRestructuringSampleLine = readonly [string, "debit" | "credit", string];
export interface DebtRestructuringSampleEntries {
  readonly creditor: readonly DebtRestructuringSampleLine[];
  readonly debtor: readonly DebtRestructuringSampleLine[];
}
export interface DebtRestructuringContrast {
  readonly inputs: DebtRestructuringSampleInputs;
  readonly expected: DebtRestructuringExpectation;
}
export interface DebtRestructuringScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: DebtRestructuringSampleAsset;
  readonly expected: DebtRestructuringExpectation;
  /** The sample's two entry previews, line by line. */
  readonly entries: DebtRestructuringSampleEntries;
}

/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface DebtRestructuringFieldErrorCase {
  readonly inputs: DebtRestructuringSampleInputs;
  readonly issues: readonly string[];
}
