import {
  type DefinedBenefitPlanClaims,
  definedBenefitPlanClaims,
} from "./defined-benefit-plan-claims.ts";
import type { DefinedBenefitPlanUnits } from "./defined-benefit-plan-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-84 (D1326 ③④): FA-41's exact layer. Amounts are whole cents and the discount rate whole
// hundredths of a percent, all BigInt. The only rounding is the two interest amounts, each half
// up to the cent by `interest`; everything else adds and subtracts cents. Two whole-set rules come
// first, only for input without field issues, the first broken one reported.

export type DefinedBenefitPlanRuleCode = "benefits_exceed_balance" | "plan_surplus";
/** A whole-set rule is broken: its issue, without a field. */
export interface DefinedBenefitPlanInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: DefinedBenefitPlanRuleCode;
  }[];
}

/** Every shown figure as a decimal string of cents and the claim: `result`'s twelve keys. */
export interface DefinedBenefitPlanFigures {
  readonly status: "calculated";
  readonly interestCost: string;
  readonly interestIncome: string;
  readonly netInterest: string;
  readonly profitOrLoss: string;
  readonly expectedObligation: string;
  /** Actuarial loss on the obligation; a gain is negative. */
  readonly actuarialLoss: string;
  readonly expectedAssets: string;
  /** Return on plan assets excluding interest income; a shortfall is negative. */
  readonly returnExcludingInterest: string;
  /** The remeasurement in other comprehensive income; a gain is positive. */
  readonly otherComprehensiveIncome: string;
  readonly openingNetLiability: string;
  readonly closingNetLiability: string;
  readonly claims: DefinedBenefitPlanClaims;
}

/** One hundred percent in hundredths of a percent: a rate's denominator. */
const RATE_SCALE = 10_000n;

/** A balance's interest for the period at the discount rate, half up to the cent. */
const interest = (balance: bigint, rate: bigint) => roundedUnits(balance * rate, RATE_SCALE);

/** Interest cost and interest income, the two amounts both whole-set rules and the figures use. */
function interests(units: DefinedBenefitPlanUnits) {
  return {
    cost: interest(units.openingObligation, units.discountRate),
    income: interest(units.openingAssets, units.discountRate),
  };
}

/** The first whole-set rule the input breaks: benefits beyond a balance, then a plan surplus. */
export function definedBenefitPlanRuleCodes(
  units: DefinedBenefitPlanUnits,
): DefinedBenefitPlanRuleCode[] {
  const { cost, income } = interests(units);
  const obligationBeforePayment = units.openingObligation + units.currentServiceCost + cost;
  const assetsBeforePayment = units.openingAssets + income + units.contributions;
  if (units.benefitsPaid > obligationBeforePayment || units.benefitsPaid > assetsBeforePayment)
    return ["benefits_exceed_balance"];
  const surplus =
    units.openingAssets > units.openingObligation || units.closingAssets > units.closingObligation;
  return surplus ? ["plan_surplus"] : [];
}

/** FA-41's figures and claim from a valid input that keeps both whole-set rules. */
export function definedBenefitPlanFigures(
  units: DefinedBenefitPlanUnits,
): DefinedBenefitPlanFigures {
  const { cost, income } = interests(units);
  const netInterest = cost - income;
  const expectedObligation =
    units.openingObligation + units.currentServiceCost + cost - units.benefitsPaid;
  const expectedAssets = units.openingAssets + income + units.contributions - units.benefitsPaid;
  const actuarialLoss = units.closingObligation - expectedObligation;
  const returnExcludingInterest = units.closingAssets - expectedAssets;
  const otherComprehensiveIncome = returnExcludingInterest - actuarialLoss;
  return {
    status: "calculated",
    interestCost: fixed(cost, 2),
    interestIncome: fixed(income, 2),
    netInterest: fixed(netInterest, 2),
    profitOrLoss: fixed(units.currentServiceCost + netInterest, 2),
    expectedObligation: fixed(expectedObligation, 2),
    actuarialLoss: fixed(actuarialLoss, 2),
    expectedAssets: fixed(expectedAssets, 2),
    returnExcludingInterest: fixed(returnExcludingInterest, 2),
    otherComprehensiveIncome: fixed(otherComprehensiveIncome, 2),
    openingNetLiability: fixed(units.openingObligation - units.openingAssets, 2),
    closingNetLiability: fixed(units.closingObligation - units.closingAssets, 2),
    claims: definedBenefitPlanClaims(otherComprehensiveIncome),
  };
}
