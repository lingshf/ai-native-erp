// MA-14 (FAMA-27, D1017): the transfer-pricing sample shape. Decimal strings, two decimals; units
// are whole numbers. The textbook layer cannot import contracts, so these mirror
// contracts/transfer-pricing.ts and contracts/transfer-pricing-figures.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface TransferPricingSampleInputs {
  readonly quantity: string;
  readonly idleCapacity: string;
  readonly marketPrice: string;
  readonly variableCost: string;
  readonly fixedCostPerUnit: string;
  readonly markupRate: string;
  readonly buyerOutsidePrice: string;
}
type Effect = "gain" | "zero" | "loss";
export interface TransferMethodExpectation {
  readonly price: string;
  readonly sellerGain: string;
  readonly sellerEffect: Effect;
  readonly buyerGain: string;
  readonly buyerEffect: Effect;
  readonly sellerAccepts: boolean;
  readonly buyerAccepts: boolean;
  readonly transfers: boolean;
  readonly goalConflict: boolean;
}
/** Keys and order as the scope's `result`. */
export interface TransferPricingExpectation {
  readonly range: {
    readonly displacedUnits: string;
    readonly opportunityCostPerUnit: string;
    readonly minimumPrice: string;
    readonly maximumPrice: string;
    readonly exists: boolean;
    readonly companyGain: string;
    readonly companyEffect: Effect;
  };
  readonly market: TransferMethodExpectation;
  readonly costPlus: TransferMethodExpectation;
  readonly negotiated: TransferMethodExpectation | null;
}
export interface TransferPricingContrast {
  readonly inputs: TransferPricingSampleInputs;
  readonly expected: TransferPricingExpectation;
}
export interface TransferPricingScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `transferPricing` scope's inputs, as decimal strings. */
  readonly inputs: TransferPricingSampleInputs;
  readonly expected: TransferPricingExpectation;
}
