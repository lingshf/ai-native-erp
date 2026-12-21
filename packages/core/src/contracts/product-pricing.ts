import { type ProductPricingFigures, productPricingFigures } from "./product-pricing-calc.ts";
import {
  type ProductPricingFieldIssue,
  type ProductPricingInput,
  productPricingFieldIssues,
  productPricingUnits,
} from "./product-pricing-fields.ts";

// FAMA-76 (D1310): MA-33's product pricing — full-cost-plus, variable-cost-plus and target
// costing. A subpath export of its own (D814): the page calculates in the browser and the
// `productPricing` interpret scope recomputes on the server with the same code. The field rules
// are -fields.ts, the wire schema -schema.ts, the calculation -calc.ts and the claim gate
// -claims.ts. There is no whole-set rule: every valid input has a result.

/** Some field is empty, malformed or out of range. */
export interface ProductPricingFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ProductPricingFieldIssue[];
}
export type ProductPricingResult = ProductPricingFigures | ProductPricingFieldProblems;

/** MA-33's figures and claims, or the field problems. */
export function calculateProductPricing(input: ProductPricingInput): ProductPricingResult {
  const issues = productPricingFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return productPricingFigures(productPricingUnits(input));
}

export type { ProductPricingCents, ProductPricingFigures } from "./product-pricing-calc.ts";
export {
  type ClaimLanguage,
  type ProductPricingClaimFigures,
  type ProductPricingClaimSource,
  productPricingClaimFigures,
  productPricingClaimText,
  productPricingTeaching,
} from "./product-pricing-claim-text.ts";
export {
  type ProductPricingClaims,
  type ProductPricingFullPrice,
  type ProductPricingGap,
  productPricingClaimValues,
} from "./product-pricing-claims.ts";
export {
  PRODUCT_PRICING_MAX_TEXT,
  type ProductPricingField,
  type ProductPricingFieldCode,
  type ProductPricingFieldIssue,
  type ProductPricingInput,
  productPricingFieldIssue,
  productPricingFieldIssues,
  productPricingFieldRange,
  productPricingFieldText,
  productPricingFieldUnits,
  productPricingFieldWhole,
  productPricingFields,
  productPricingText,
} from "./product-pricing-fields.ts";
