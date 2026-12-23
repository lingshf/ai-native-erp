import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type CustomerLoyaltyPointsClaims,
  customerLoyaltyPointsClaims,
} from "./customer-loyalty-points-claims.ts";
import {
  CUSTOMER_LOYALTY_POINTS_PERCENT,
  type CustomerLoyaltyPointsUnits,
} from "./customer-loyalty-points-fields.ts";

// FAMA-92 (D1347 ③④): FA-45's exact layer. Amounts are whole cents, the rate whole hundredths
// of a percent and points whole, all BigInt. The stand-alone prices are kept in one unit, a
// ten-thousandth of a cent (cents × 100.00%), so the points' price N × u × r is exact; every
// allocated amount, revenue and liability is an exact fraction of cents, and each shown value is
// rounded once, half away from zero (no largest-remainder step, unlike FA-21). Three whole-set
// rules come first, only for input without field issues, the first broken one reported.

export type CustomerLoyaltyPointsRuleCode =
  | "expected_exceeds_granted"
  | "redeemed_exceeds_expected"
  | "prior_exceeds_cumulative";
/** A whole-set rule is broken: its issue, without a field. */
export interface CustomerLoyaltyPointsInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: CustomerLoyaltyPointsRuleCode;
  }[];
}

/** The allocation table's two ratios, in percent to two places. */
export interface CustomerLoyaltyPointsRatios {
  readonly goods: string;
  readonly points: string;
}

/** The two tables' figures as decimal strings, and the claims. */
export interface CustomerLoyaltyPointsFigures {
  readonly status: "calculated";
  /** Sp = N × u × r. */
  readonly pointsStandalonePrice: string;
  /** S = Sg + Sp. */
  readonly standaloneTotal: string;
  /** G = P × Sg ÷ S. */
  readonly goodsAllocated: string;
  /** A = P × Sp ÷ S. */
  readonly pointsAllocated: string;
  readonly ratios: CustomerLoyaltyPointsRatios;
  /** C = A × R ÷ E. */
  readonly cumulativeRevenue: string;
  /** I = C − Q. */
  readonly currentRevenue: string;
  /** L = A − C. */
  readonly contractLiability: string;
  readonly claims: CustomerLoyaltyPointsClaims;
}

const PERCENT = CUSTOMER_LOYALTY_POINTS_PERCENT;

/** The stand-alone prices in ten-thousandths of a cent: goods, points and their total. */
function standalone(units: CustomerLoyaltyPointsUnits) {
  const goods = units.goodsStandalonePrice * PERCENT;
  const points = units.pointsGranted * units.pointValue * units.expectedRedemptionRate;
  return { goods, points, total: goods + points };
}

/** C = P × Sp × R ÷ (S × E) cents, as its numerator and denominator. */
function cumulative(units: CustomerLoyaltyPointsUnits) {
  const prices = standalone(units);
  return {
    numerator: units.contractPrice * prices.points * units.pointsRedeemed,
    denominator: prices.total * units.expectedTotalRedemption,
  };
}

/** The first whole-set rule the input breaks; the cumulative revenue is compared exactly. */
export function customerLoyaltyPointsRuleCodes(
  units: CustomerLoyaltyPointsUnits,
): CustomerLoyaltyPointsRuleCode[] {
  if (units.expectedTotalRedemption > units.pointsGranted) return ["expected_exceeds_granted"];
  if (units.pointsRedeemed > units.expectedTotalRedemption) return ["redeemed_exceeds_expected"];
  const { numerator, denominator } = cumulative(units);
  return units.priorPointsRevenue * denominator > numerator ? ["prior_exceeds_cumulative"] : [];
}

/** An exact amount of `numerator ÷ denominator` cents, shown to the cent. */
const cents = (numerator: bigint, denominator: bigint) =>
  fixed(roundedUnits(numerator, denominator), 2);
/** A stand-alone price's share of the total, in percent to two places. */
const ratio = (part: bigint, total: bigint) => fixed(roundedUnits(part * PERCENT, total), 2);

/** FA-45's figures and claims from a valid input that keeps the three whole-set rules. */
export function customerLoyaltyPointsFigures(
  units: CustomerLoyaltyPointsUnits,
): CustomerLoyaltyPointsFigures {
  const prices = standalone(units);
  const price = units.contractPrice;
  const { numerator, denominator } = cumulative(units);
  const allocatedToPoints = price * prices.points * units.expectedTotalRedemption;
  return {
    status: "calculated",
    pointsStandalonePrice: cents(prices.points, PERCENT),
    standaloneTotal: cents(prices.total, PERCENT),
    goodsAllocated: cents(price * prices.goods, prices.total),
    pointsAllocated: cents(price * prices.points, prices.total),
    ratios: {
      goods: ratio(prices.goods, prices.total),
      points: ratio(prices.points, prices.total),
    },
    cumulativeRevenue: cents(numerator, denominator),
    currentRevenue: cents(numerator - units.priorPointsRevenue * denominator, denominator),
    contractLiability: cents(allocatedToPoints - numerator, denominator),
    claims: customerLoyaltyPointsClaims({
      contractPrice: price * PERCENT,
      standaloneTotal: prices.total,
      pointsRedeemed: units.pointsRedeemed,
      expectedTotalRedemption: units.expectedTotalRedemption,
    }),
  };
}
