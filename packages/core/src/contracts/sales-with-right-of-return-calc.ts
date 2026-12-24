import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type SalesWithRightOfReturnClaims,
  salesWithRightOfReturnClaims,
} from "./sales-with-right-of-return-claims.ts";
import {
  SALES_WITH_RIGHT_OF_RETURN_PERCENT,
  type SalesWithRightOfReturnUnits,
} from "./sales-with-right-of-return-fields.ts";

// FAMA-94 (D1352): FA-46's exact layer. Amounts are whole cents, the rates whole hundredths of a
// percent and units whole, all BigInt. Every figure is kept in one unit, a ten-thousandth of a
// cent (cents × 100.00%), so the refund liability, the return asset and each adjustment are exact;
// each shown value is rounded once, half away from zero, so a column may differ from its subtotal
// or total by 0.01. One whole-set rule comes first, only for input without field issues.

export type SalesWithRightOfReturnRuleCode = "returned_exceeds_sold";
/** The whole-set rule is broken: its issue, without a field. */
export interface SalesWithRightOfReturnInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: SalesWithRightOfReturnRuleCode;
  }[];
}

/** The two tables' 16 distinct figures as decimal strings (six may be negative), and the claims. */
export interface SalesWithRightOfReturnFigures {
  readonly status: "calculated";
  /** F0 = n × p × r0. */
  readonly refundLiabilityAtSale: string;
  /** B0 = n × c × r0. */
  readonly returnAssetAtSale: string;
  /** ΔF = F1 − F0. */
  readonly refundLiabilityChange: string;
  /** ΔB = B1 − B0. */
  readonly returnAssetChange: string;
  /** F1 = n × p × r1. */
  readonly refundLiability: string;
  /** B1 = n × c × r1. */
  readonly returnAsset: string;
  /** RP = k × p. */
  readonly refundsPaid: string;
  /** RC = k × c. */
  readonly returnedGoodsCost: string;
  /** dR = F1 − RP, also the revenue adjustment when returns end. */
  readonly refundLiabilityLeft: string;
  /** dC = B1 − RC, also the cost adjustment when returns end. */
  readonly returnAssetLeft: string;
  /** Rev0 = n × p − F0. */
  readonly revenueAtSale: string;
  /** Cost0 = n × c − B0. */
  readonly costAtSale: string;
  /** −ΔF. */
  readonly revenueChange: string;
  /** −ΔB. */
  readonly costChange: string;
  /** (n − k) × p. */
  readonly cumulativeRevenue: string;
  /** (n − k) × c. */
  readonly cumulativeCost: string;
  readonly claims: SalesWithRightOfReturnClaims;
}

const PERCENT = SALES_WITH_RIGHT_OF_RETURN_PERCENT;

/** The whole-set rule: no more units come back than were sold. */
export function salesWithRightOfReturnRuleCodes(
  units: SalesWithRightOfReturnUnits,
): SalesWithRightOfReturnRuleCode[] {
  return units.unitsReturned > units.quantitySold ? ["returned_exceeds_sold"] : [];
}

/**
 * One column pair for a unit amount (the price for the refund liability and revenue, the cost for
 * the return asset and cost of sales), exact in ten-thousandths of a cent.
 */
function exactColumn(unitAmount: bigint, units: SalesWithRightOfReturnUnits) {
  const sold = units.quantitySold * unitAmount;
  const atSale = sold * units.expectedReturnRate;
  const balance = sold * units.revisedReturnRate;
  const returned = units.unitsReturned * unitAmount * PERCENT;
  return {
    atSale,
    change: balance - atSale,
    balance,
    returned,
    left: balance - returned,
    recognisedAtSale: sold * PERCENT - atSale,
    cumulative: sold * PERCENT - returned,
  };
}

/** An exact amount in ten-thousandths of a cent, shown to the cent. */
const cents = (amount: bigint) => fixed(roundedUnits(amount, PERCENT), 2);

/** FA-46's figures and claims from a valid input that keeps the whole-set rule. */
export function salesWithRightOfReturnFigures(
  units: SalesWithRightOfReturnUnits,
): SalesWithRightOfReturnFigures {
  const price = exactColumn(units.unitPrice, units);
  const cost = exactColumn(units.unitCost, units);
  return {
    status: "calculated",
    refundLiabilityAtSale: cents(price.atSale),
    returnAssetAtSale: cents(cost.atSale),
    refundLiabilityChange: cents(price.change),
    returnAssetChange: cents(cost.change),
    refundLiability: cents(price.balance),
    returnAsset: cents(cost.balance),
    refundsPaid: cents(price.returned),
    returnedGoodsCost: cents(cost.returned),
    refundLiabilityLeft: cents(price.left),
    returnAssetLeft: cents(cost.left),
    revenueAtSale: cents(price.recognisedAtSale),
    costAtSale: cents(cost.recognisedAtSale),
    revenueChange: cents(-price.change),
    costChange: cents(-cost.change),
    cumulativeRevenue: cents(price.cumulative),
    cumulativeCost: cents(cost.cumulative),
    claims: salesWithRightOfReturnClaims(units),
  };
}
