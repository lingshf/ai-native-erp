import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type VariableConsiderationClaims,
  variableConsiderationClaims,
} from "./variable-consideration-claims.ts";
import {
  VARIABLE_CONSIDERATION_PERCENT,
  type VariableConsiderationMethod,
  type VariableConsiderationUnits,
  variableConsiderationOutcomes,
} from "./variable-consideration-fields.ts";

// FAMA-90 (D1340): FA-44's exact layer. Amounts are whole cents and probabilities whole
// hundredths of a percent, all BigInt. Every figure is kept exact in one unit, a ten-thousandth
// of a cent (cents × 100.00%), so the expected value is never rounded inside the calculation;
// each shown value is rounded once, half away from zero. Two whole-set rules come first, only
// for input without field issues, the first broken one reported.

export type VariableConsiderationRuleCode = "probability_sum" | "most_likely_tie";
/** A whole-set rule is broken: its issue, without a field. */
export interface VariableConsiderationInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: VariableConsiderationRuleCode;
  }[];
}

/** The results table's three weighted rows, outcome 1 first. */
export interface VariableConsiderationWeighted {
  readonly outcome1: string;
  readonly outcome2: string;
  readonly outcome3: string;
}

/** The two tables' figures as decimal strings, and the claims. */
export interface VariableConsiderationFigures {
  readonly status: "calculated";
  readonly method: VariableConsiderationMethod;
  /** Each outcome's amount × probability, each rounded on its own. */
  readonly weighted: VariableConsiderationWeighted;
  /** E, the exact sum of the three weighted amounts, rounded once. */
  readonly expectedValue: string;
  /** M, the amount of the outcome with the largest probability. */
  readonly mostLikely: string;
  /** X, the chosen method's estimate. */
  readonly estimate: string;
  /** min(X, C), the variable consideration included in the transaction price. */
  readonly included: string;
  /** X − included, the amount the constraint leaves out. */
  readonly constrained: string;
  /** T = fixed consideration + included. */
  readonly transactionPrice: string;
  /** G = |E − M|, quoted only by the methodGap sentence. */
  readonly gap: string;
  readonly claims: VariableConsiderationClaims;
}

const outcomeAmounts = (units: VariableConsiderationUnits) =>
  variableConsiderationOutcomes.map((outcome) => ({
    amount: units[outcome.amount],
    probability: units[outcome.probability],
  }));

/** The amounts of the outcomes sharing the largest probability. */
function mostLikelyAmounts(units: VariableConsiderationUnits) {
  const outcomes = outcomeAmounts(units);
  const top = outcomes.reduce(
    (most, { probability }) => (probability > most ? probability : most),
    0n,
  );
  return new Set(
    outcomes.filter(({ probability }) => probability === top).map(({ amount }) => amount),
  );
}

/** The first whole-set rule the input breaks: the probabilities' sum, then a tie of amounts. */
export function variableConsiderationRuleCodes(
  units: VariableConsiderationUnits,
): VariableConsiderationRuleCode[] {
  const sum = outcomeAmounts(units).reduce((total, { probability }) => total + probability, 0n);
  if (sum !== VARIABLE_CONSIDERATION_PERCENT) return ["probability_sum"];
  return mostLikelyAmounts(units).size > 1 ? ["most_likely_tie"] : [];
}

/** An exact figure (in ten-thousandths of a cent) shown to the cent. */
const shown = (exact: bigint) => fixed(roundedUnits(exact, VARIABLE_CONSIDERATION_PERCENT), 2);
/** Cents in the exact unit. */
const exactOf = (cents: bigint) => cents * VARIABLE_CONSIDERATION_PERCENT;

/** FA-44's figures and claims from a valid input that keeps both whole-set rules. */
export function variableConsiderationFigures(
  units: VariableConsiderationUnits,
): VariableConsiderationFigures {
  const [w1, w2, w3] = outcomeAmounts(units).map(({ amount, probability }) => amount * probability);
  const expectedValue = w1 + w2 + w3;
  const [mostLikelyCents = 0n] = mostLikelyAmounts(units);
  const mostLikely = exactOf(mostLikelyCents);
  const estimate = units.method === "expectedValue" ? expectedValue : mostLikely;
  const constraintAmount = exactOf(units.constraintAmount);
  const included = estimate < constraintAmount ? estimate : constraintAmount;
  const gap = expectedValue - mostLikely;
  return {
    status: "calculated",
    method: units.method,
    weighted: { outcome1: shown(w1), outcome2: shown(w2), outcome3: shown(w3) },
    expectedValue: shown(expectedValue),
    mostLikely: shown(mostLikely),
    estimate: shown(estimate),
    included: shown(included),
    constrained: shown(estimate - included),
    transactionPrice: shown(exactOf(units.fixedConsideration) + included),
    gap: shown(gap < 0n ? -gap : gap),
    claims: variableConsiderationClaims({ expectedValue, mostLikely, estimate, constraintAmount }),
  };
}
