// MA-12 (FAMA-24, D993): the product-mix sample shape. Decimal strings, two decimals.
// The textbook layer cannot import contracts, so these mirror contracts/product-mix.ts and
// contracts/product-mix-plan.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface ProductMixSampleProduct {
  readonly label: string;
  readonly unitPrice: string;
  readonly unitVariableCost: string;
  readonly resourcePerUnit: string;
  readonly maxDemand: string;
}
export interface ProductMixSampleInputs {
  readonly products: readonly ProductMixSampleProduct[];
  readonly capacity: string;
  readonly fixedCosts: string;
}
/** One product row as the scope's `result` shows it, in input order. */
export interface ProductMixProductExpectation {
  readonly label: string;
  readonly unitContribution: string;
  readonly contributionPerHour: string;
  readonly rank: number | null;
  readonly quantity: number;
  readonly hoursUsed: string;
  readonly contribution: string;
  readonly demandMet: boolean;
  readonly negativeMargin: boolean;
}
/** Keys and order as the scope's `result`; shown-layer strings. */
export interface ProductMixExpectation {
  readonly status: "value";
  readonly products: readonly ProductMixProductExpectation[];
  readonly totals: {
    readonly hoursUsed: string;
    readonly idleHours: string;
    readonly contribution: string;
    readonly fixedCosts: string;
    readonly profit: string;
    readonly nextContributionPerHour: string | null;
    readonly extraHourContribution: string;
  };
  readonly byUnitContribution: {
    readonly quantities: readonly number[];
    readonly contribution: string;
    readonly profit: string;
    readonly difference: string;
  };
}
export interface ProductMixScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `productMix` scope's inputs, as decimal strings. */
  readonly inputs: ProductMixSampleInputs;
  readonly expected: ProductMixExpectation;
}
