import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type UnequalLifeProjectsBasis,
  type UnequalLifeProjectsClaims,
  type UnequalLifeProjectsRatio,
  unequalLifeProjectsClaims,
} from "./unequal-life-projects-claims.ts";
import {
  UNEQUAL_LIFE_PROJECTS_RATE_UNITS,
  type UnequalLifeProjectsUnits,
} from "./unequal-life-projects-fields.ts";

// FAMA-97 (D1362): the one whole-set rule, judged once the seven fields are valid, and every shown
// figure. With r = k ÷ 10⁴ (k in 0.01%), the annuity factor f(n) = (1 − (1 + r)^−n) ÷ r is kept
// as an exact fraction in closed form, written here once and not imported from MA-6 or MA-40
// (D1328). NPV = C × f(n) − I and EA = NPV ÷ f(n), in cents; the common period L = lcm(nA, nB),
// and each project repeated L ÷ n times is worth NPV × Σ (1 + r)^(−j·n), which equals EA × f(L).
// Each shown value is rounded once, half away from zero: factors to 0.0001, money to 0.01.

/** The one whole-set rule: equal lives are compared on net present value, outside this page. */
export const unequalLifeProjectsRuleCodes = ["same_life"] as const;
export type UnequalLifeProjectsRuleCode = (typeof unequalLifeProjectsRuleCodes)[number];
/** The whole-set rule is broken: its issue, without a field. */
export interface UnequalLifeProjectsInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: UnequalLifeProjectsRuleCode;
  }[];
}

/** One project's shown values: decimal strings, the factor to four places, money to two. */
export interface UnequalLifeProjectsProjectFigures {
  readonly annuityFactor: string;
  readonly netPresentValue: string;
  readonly equivalentAnnuity: string;
  readonly commonPeriodValue: string;
  readonly timesInvested: string;
}
/** Every shown figure and the claims. */
export interface UnequalLifeProjectsFigures {
  readonly status: "calculated";
  readonly projectA: UnequalLifeProjectsProjectFigures;
  readonly projectB: UnequalLifeProjectsProjectFigures;
  readonly commonLife: string;
  readonly claims: UnequalLifeProjectsClaims;
}

const D = UNEQUAL_LIFE_PROJECTS_RATE_UNITS;
const ratio = (numerator: bigint, denominator: bigint): UnequalLifeProjectsRatio => ({
  numerator,
  denominator,
});

/** f(n) = ((D + k)ⁿ − Dⁿ) × D ÷ (k × (D + k)ⁿ): the closed form with r = k ÷ D. */
export function unequalLifeProjectsFactor(rate: bigint, life: bigint): UnequalLifeProjectsRatio {
  const grown = (D + rate) ** life;
  return ratio((grown - D ** life) * D, rate * grown);
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));
/** The common period: the least common multiple of the two lives. */
export const unequalLifeProjectsCommonLife = (a: bigint, b: bigint) => (a * b) / gcd(a, b);

/** Σ_{j<reps} (D ÷ (D + k))^(j·n), over the common denominator (D + k)^((reps − 1)·n). */
function chainSum(rate: bigint, life: bigint, reps: bigint): UnequalLifeProjectsRatio {
  let numerator = 0n;
  for (let j = 0n; j < reps; j += 1n) {
    numerator += D ** (j * life) * (D + rate) ** ((reps - 1n - j) * life);
  }
  return ratio(numerator, (D + rate) ** ((reps - 1n) * life));
}

const money = (value: UnequalLifeProjectsRatio) =>
  fixed(roundedUnits(value.numerator, value.denominator), 2);

/** One project's exact values and shown figures. */
function project(units: UnequalLifeProjectsUnits, side: "A" | "B", commonLife: bigint) {
  const rate = units.discountRate;
  const life = units[`life${side}`];
  const factor = unequalLifeProjectsFactor(rate, life);
  const top = units[`annualCashFlow${side}`] * factor.numerator;
  const net = top - units[`investment${side}`] * factor.denominator;
  const basis: UnequalLifeProjectsBasis = {
    netPresentValue: ratio(net, factor.denominator),
    equivalentAnnuity: ratio(net, factor.numerator),
  };
  const reps = commonLife / life;
  const chain = chainSum(rate, life, reps);
  const figures: UnequalLifeProjectsProjectFigures = {
    annuityFactor: fixed(roundedUnits(factor.numerator * D, factor.denominator), 4),
    netPresentValue: money(basis.netPresentValue),
    equivalentAnnuity: money(basis.equivalentAnnuity),
    commonPeriodValue: money(ratio(net * chain.numerator, factor.denominator * chain.denominator)),
    timesInvested: String(reps),
  };
  return { basis, figures };
}

/** The first whole-set rule the input breaks, or undefined. */
export const unequalLifeProjectsRule = (
  units: UnequalLifeProjectsUnits,
): UnequalLifeProjectsRuleCode | undefined =>
  units.lifeA === units.lifeB ? "same_life" : undefined;

/** MA-45's shown figures and claims from valid input, or the whole-set rule it breaks. */
export function unequalLifeProjectsFigures(
  units: UnequalLifeProjectsUnits,
): UnequalLifeProjectsFigures | UnequalLifeProjectsInvalid {
  const rule = unequalLifeProjectsRule(units);
  if (rule) return { status: "invalid", issues: [{ path: [], code: rule }] };
  const commonLife = unequalLifeProjectsCommonLife(units.lifeA, units.lifeB);
  const a = project(units, "A", commonLife);
  const b = project(units, "B", commonLife);
  return {
    status: "calculated",
    projectA: a.figures,
    projectB: b.figures,
    commonLife: String(commonLife),
    claims: unequalLifeProjectsClaims(a.basis, b.basis),
  };
}
