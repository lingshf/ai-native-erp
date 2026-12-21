// MA-33 (FAMA-76, D1310): the product pricing sample shape. Amounts are yuan and rates
// percentages with at most two places, the units produced a whole number, all as text. The
// textbook layer cannot import contracts, so these mirror contracts/product-pricing-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the nine inputs, in Tab order. */
export interface ProductPricingSampleInputs {
  readonly directMaterials: string;
  readonly directLabour: string;
  readonly variableOverhead: string;
  readonly fixedOverhead: string;
  readonly quantity: string;
  readonly fullCostMarkup: string;
  readonly variableCostMarkup: string;
  readonly targetPrice: string;
  readonly targetMargin: string;
}

/** The two claims (D1310 ⑤). */
export interface ProductPricingSampleClaims {
  readonly gap: "aboveTarget" | "withinTarget";
  readonly fullPrice: "aboveMarket" | "notAboveMarket";
}

/** The result's keys in its order; only the cost gap is signed. */
export interface ProductPricingExpectation {
  readonly status: "calculated";
  readonly unitVariableCost: string;
  readonly unitFixedOverhead: string;
  readonly unitManufacturingCost: string;
  readonly fullCostPlusPrice: string;
  readonly variableCostPlusPrice: string;
  readonly unitTargetProfit: string;
  readonly targetCost: string;
  readonly costGap: string;
  readonly claims: ProductPricingSampleClaims;
}

export interface ProductPricingContrast {
  readonly inputs: ProductPricingSampleInputs;
  readonly expected: ProductPricingExpectation;
}
export interface ProductPricingScenario extends ProductPricingContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface ProductPricingIssueCase {
  readonly inputs: ProductPricingSampleInputs;
  readonly issues: readonly string[];
}
