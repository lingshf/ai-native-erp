import { type ProductPricingClaims, productPricingClaims } from "./product-pricing-claims.ts";
import type { ProductPricingUnits } from "./product-pricing-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-76 (D1310 ④): MA-33's three pricing references for one product — full-cost-plus,
// variable-cost-plus and target costing. Amounts are whole cents, rates basis points
// (R = 10,000), all BigInt. Only four rows are rounded (FOHu, P1, P2 and TPr), half a cent away
// from zero (roundedUnits); P1 marks up the rounded UMC shown in the table, as the textbook does
// it step by step. Every other row is a sum or difference of rounded rows, so the table adds up.

/** Every calculated row in cents, in the result tables' order (TP is the input). */
export interface ProductPricingCents {
  /** VMC = DM + DL + VOH. */
  readonly unitVariableCost: bigint;
  /** FOHu = FOH / Q. */
  readonly unitFixedOverhead: bigint;
  /** UMC = VMC + FOHu. */
  readonly unitManufacturingCost: bigint;
  /** P1 = UMC × (1 + m1). */
  readonly fullCostPlusPrice: bigint;
  /** P2 = VMC × (1 + m2). */
  readonly variableCostPlusPrice: bigint;
  /** TPr = TP × tm. */
  readonly unitTargetProfit: bigint;
  /** TC = TP − TPr. */
  readonly targetCost: bigint;
  /** gap = UMC − TC, signed. */
  readonly costGap: bigint;
}

/** Every calculated figure as a decimal string, and the claims. */
export type ProductPricingFigures = { readonly status: "calculated" } & Readonly<
  Record<keyof ProductPricingCents, string>
> & { readonly claims: ProductPricingClaims };

const R = 10_000n;

/** `amount` marked up by `rate` basis points, rounded once. */
const markedUp = (amount: bigint, rate: bigint) => roundedUnits(amount * (R + rate), R);

/** Every row of one valid input. */
export function productPricingCents(units: ProductPricingUnits): ProductPricingCents {
  const unitVariableCost = units.directMaterials + units.directLabour + units.variableOverhead;
  const unitFixedOverhead = roundedUnits(units.fixedOverhead, units.quantity);
  const unitManufacturingCost = unitVariableCost + unitFixedOverhead;
  const unitTargetProfit = roundedUnits(units.targetPrice * units.targetMargin, R);
  const targetCost = units.targetPrice - unitTargetProfit;
  return {
    unitVariableCost,
    unitFixedOverhead,
    unitManufacturingCost,
    fullCostPlusPrice: markedUp(unitManufacturingCost, units.fullCostMarkup),
    variableCostPlusPrice: markedUp(unitVariableCost, units.variableCostMarkup),
    unitTargetProfit,
    targetCost,
    costGap: unitManufacturingCost - targetCost,
  };
}

/** MA-33's figures and claims from a valid input. */
export function productPricingFigures(units: ProductPricingUnits): ProductPricingFigures {
  const cents = productPricingCents(units);
  const texts = Object.fromEntries(
    Object.entries(cents).map(([key, value]) => [key, fixed(value, 2)]),
  ) as Record<keyof ProductPricingCents, string>;
  const claims = productPricingClaims({ ...cents, targetPrice: units.targetPrice });
  return { status: "calculated", ...texts, claims };
}
