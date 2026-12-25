import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type CapitalStructureBasis,
  type CapitalStructureClaims,
  type CapitalStructurePlan,
  type CapitalStructureRatio,
  capitalStructureClaims,
} from "./capital-structure-claims.ts";
import type { CapitalStructureUnits } from "./capital-structure-fields.ts";

// FAMA-99 (D1365): the two whole-set rules, judged once the thirteen fields are valid, and every
// shown figure. Rates arrive in 0.01% (R = 10⁴ per 1), beta in 0.01 and money in cents. The cost
// of equity Ks = Rf + β(Rm − Rf) is written here once and not imported from MA-23 (D1328).
// Equity S = (EBIT − D·Kd)(1 − T) ÷ Ks, V = D + S, WACC = Kd(1 − T)·D ÷ V + Ks·S ÷ V, all exact;
// WACC × V = EBIT × (1 − T) for every plan. Each shown value is rounded once, half away from zero:
// money to 0.01 and percentages to 0.01 (without "%").

/** The whole-set rules, in the order they are judged. */
export const capitalStructureRuleCodes = [
  "market_not_above_risk_free",
  "interest_not_below_ebit",
] as const;
export type CapitalStructureRuleCode = (typeof capitalStructureRuleCodes)[number];
/** A whole-set rule is broken: its issue, without a field. */
export interface CapitalStructureInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: CapitalStructureRuleCode;
  }[];
}

/** One plan's shown values: percentages and money as decimal strings to two places. */
export interface CapitalStructurePlanFigures {
  readonly costOfEquity: string;
  readonly equityValue: string;
  readonly enterpriseValue: string;
  readonly weightedAverageCost: string;
}
/** Every shown figure and the claims. */
export interface CapitalStructureFigures {
  readonly status: "calculated";
  readonly plan1: CapitalStructurePlanFigures;
  readonly plan2: CapitalStructurePlanFigures;
  readonly plan3: CapitalStructurePlanFigures;
  readonly afterTaxEbit: string;
  readonly leverageGain: string;
  readonly claims: CapitalStructureClaims;
}

/** 0.01% units per 1. */
const R = 10_000n;
/** Beta units per 1. */
const B = 100n;

const ratio = (numerator: bigint, denominator: bigint): CapitalStructureRatio => ({
  numerator,
  denominator,
});
const money = (value: CapitalStructureRatio) =>
  fixed(roundedUnits(value.numerator, value.denominator), 2);
/** A rate (as a fraction of 1) in percent to two places: × 10⁴ hundredths of a percent. */
const percent = (rate: CapitalStructureRatio) =>
  fixed(roundedUnits(rate.numerator * R, rate.denominator), 2);
const sum = (a: CapitalStructureRatio, b: CapitalStructureRatio) =>
  ratio(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator);

/** Ks = Rf + β(Rm − Rf), as a fraction of 1. */
export const capitalStructureCostOfEquity = (units: CapitalStructureUnits, beta: bigint) =>
  ratio(B * units.riskFree + beta * (units.marketReturn - units.riskFree), B * R);

/** One plan's exact values: debt, Ks, S, V and WACC; money in cents, rates as fractions of 1. */
export function capitalStructurePlanExact(units: CapitalStructureUnits, plan: 1 | 2 | 3) {
  const debt = units[`debt${plan}`];
  const debtRate = units[`debtRate${plan}`];
  const keep = R - units.taxRate;
  const costOfEquity = capitalStructureCostOfEquity(units, units[`beta${plan}`]);
  const netIncome = ratio((units.ebit * R - debt * debtRate) * keep, R * R);
  const equityValue = ratio(
    netIncome.numerator * costOfEquity.denominator,
    netIncome.denominator * costOfEquity.numerator,
  );
  const enterpriseValue = sum(ratio(debt, 1n), equityValue);
  const afterTaxInterest = ratio(debt * debtRate * keep, R * R);
  const weightedAverageCost = ratio(
    (afterTaxInterest.numerator + netIncome.numerator) * enterpriseValue.denominator,
    R * R * enterpriseValue.numerator,
  );
  return { debt, costOfEquity, equityValue, enterpriseValue, weightedAverageCost };
}

/** The first whole-set rule the input breaks, or undefined. */
export function capitalStructureRule(
  units: CapitalStructureUnits,
): CapitalStructureRuleCode | undefined {
  if (units.marketReturn <= units.riskFree) return "market_not_above_risk_free";
  const interestTooHigh = ([1, 2, 3] as const).some(
    (plan) => units[`debt${plan}`] * units[`debtRate${plan}`] >= units.ebit * R,
  );
  return interestTooHigh ? "interest_not_below_ebit" : undefined;
}

type PlanExact = ReturnType<typeof capitalStructurePlanExact>;

const planFigures = (exact: PlanExact): CapitalStructurePlanFigures => ({
  costOfEquity: percent(exact.costOfEquity),
  equityValue: money(exact.equityValue),
  enterpriseValue: money(exact.enterpriseValue),
  weightedAverageCost: percent(exact.weightedAverageCost),
});

const exactPlans = (units: CapitalStructureUnits) =>
  ({
    plan1: capitalStructurePlanExact(units, 1),
    plan2: capitalStructurePlanExact(units, 2),
    plan3: capitalStructurePlanExact(units, 3),
  }) satisfies Record<CapitalStructurePlan, CapitalStructureBasis & PlanExact>;

/** The plans sharing the exactly highest enterprise value; only for input that passes the rules. */
export const capitalStructureBestPlans = (units: CapitalStructureUnits) =>
  capitalStructureClaims(exactPlans(units)).bestPlans;

/** MA-46's shown figures and claims from valid input, or the first whole-set rule it breaks. */
export function capitalStructureFigures(
  units: CapitalStructureUnits,
): CapitalStructureFigures | CapitalStructureInvalid {
  const rule = capitalStructureRule(units);
  if (rule) return { status: "invalid", issues: [{ path: [], code: rule }] };
  const exact = exactPlans(units);
  const decision = capitalStructureClaims(exact);
  return {
    status: "calculated",
    plan1: planFigures(exact.plan1),
    plan2: planFigures(exact.plan2),
    plan3: planFigures(exact.plan3),
    afterTaxEbit: money(ratio(units.ebit * (R - units.taxRate), R)),
    leverageGain: money(decision.leverageGain),
    claims: decision.claims,
  };
}
