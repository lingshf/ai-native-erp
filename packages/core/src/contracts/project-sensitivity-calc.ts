import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type ProjectSensitivityClaims,
  type ProjectSensitivityCoefficients,
  type ProjectSensitivityVariable,
  projectSensitivityClaims,
  projectSensitivityVariables,
  SENSITIVITY_STEP,
} from "./project-sensitivity-claims.ts";
import {
  compare,
  type Exact,
  exact,
  magnitude,
  minus,
  over,
  plus,
  times,
} from "./project-sensitivity-exact.ts";
import { PERCENT_UNITS, type ProjectSensitivityUnits } from "./project-sensitivity-fields.ts";

// FAMA-87 (D1332 ④): MA-40's exact layer. The inputs become exact fractions in yuan; the annual
// after-tax operating cash flow is level, so the net present value is that flow times the annuity
// factor, less the investment. Each variable's break-even value is solved in closed form, and its
// coefficient comes from recomputing the NPV with that variable alone up 10%. Every shown value is
// rounded once, half away from zero (roundedUnits); the claims read the exact coefficients.

/** The two whole-set rules, judged in this order; the first broken one blocks. */
export const projectSensitivityRuleCodes = [
  "npv_not_positive",
  "sensitivity_out_of_range",
] as const;
export type ProjectSensitivityRuleCode = (typeof projectSensitivityRuleCodes)[number];
/** A whole-set rule is broken: its issue, without a field. */
export interface ProjectSensitivityInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: ProjectSensitivityRuleCode;
  }[];
}

/** One variable's row of the break-even and sensitivity tables, as decimal strings. */
export interface ProjectSensitivityVariableRow {
  /** The value that makes NPV 0: two places. */
  readonly breakEven: string;
  /** (break-even − base) ÷ base, as a percentage with two places. */
  readonly change: string;
  /** NPV with this variable alone up 10%: two places. */
  readonly npvAtTenPercent: string;
  /** % change in NPV ÷ 10%: two places. */
  readonly coefficient: string;
}

/** Every shown figure as a decimal string, the two tables' rows and the claims. */
export interface ProjectSensitivityFigures {
  readonly status: "calculated";
  readonly contributionMargin: string;
  readonly depreciation: string;
  readonly operatingCashFlow: string;
  /** Four places. */
  readonly annuityFactor: string;
  readonly presentValue: string;
  readonly netPresentValue: string;
  readonly variables: Readonly<Record<ProjectSensitivityVariable, ProjectSensitivityVariableRow>>;
  readonly claims: ProjectSensitivityClaims;
}

/** Rule 2's bounds on |coefficient|: a break-even change between 0.01% and 1,000%. */
const COEFFICIENT_HIGH = exact(10_000n);
const COEFFICIENT_LOW = exact(1n, 10n);
const ONE = exact(1n);
const TEN_PERCENT_UP = exact(PERCENT_UNITS + SENSITIVITY_STEP, PERCENT_UNITS);
/** coefficient = (% change in NPV) ÷ 10%, i.e. the NPV's relative change × 10. */
const PER_STEP = exact(PERCENT_UNITS, SENSITIVITY_STEP);

/** The five variables in yuan (the volume in units), plus the life, the tax rate and A. */
type Variables = Readonly<Record<ProjectSensitivityVariable, Exact>>;
interface Project {
  readonly variables: Variables;
  readonly life: Exact;
  readonly tax: Exact;
  readonly annuity: Exact;
}

/**
 * A = Σ 1 ÷ (1 + r)ᵗ for t = 1…n in closed form: with r = rate ÷ 10⁴ and g = 10⁴ + rate,
 * A = 10⁴ × (gⁿ − 10⁴ⁿ) ÷ (rate × gⁿ). The sample's is 610510 ÷ 161051.
 */
export function projectSensitivityAnnuity(rate: bigint, life: bigint): Exact {
  const growth = (PERCENT_UNITS + rate) ** life;
  return exact(PERCENT_UNITS * (growth - PERCENT_UNITS ** life), rate * growth);
}

const yuan = (cents: bigint) => exact(cents, 100n);

function project(units: ProjectSensitivityUnits): Project {
  return {
    variables: {
      price: yuan(units.price),
      volume: exact(units.volume),
      unitVariableCost: yuan(units.unitVariableCost),
      fixedCost: yuan(units.fixedCost),
      investment: yuan(units.investment),
    },
    life: exact(units.life),
    tax: exact(units.taxRate, PERCENT_UNITS),
    annuity: projectSensitivityAnnuity(units.discountRate, units.life),
  };
}

/** m = p − v. */
const margin = (v: Variables) => minus(v.price, v.unitVariableCost);
/** Q × m − F: the annual operating profit before depreciation and tax. */
const cashProfit = (v: Variables) => minus(times(v.volume, margin(v)), v.fixedCost);
const depreciation = (pj: Project, v: Variables) => over(v.investment, pj.life);
/** OCF = (Q × m − F) × (1 − T) + D × T. */
const operatingCashFlow = (pj: Project, v: Variables) =>
  plus(times(cashProfit(v), minus(ONE, pj.tax)), times(depreciation(pj, v), pj.tax));
/** NPV = OCF × A − I, for the base variables or any one of them changed. */
const npvOf = (pj: Project, v: Variables) =>
  minus(times(operatingCashFlow(pj, v), pj.annuity), v.investment);

/** Each variable's value that makes NPV exactly 0, the others at their base values. */
function breakEvens(pj: Project): Variables {
  const v = pj.variables;
  const afterTax = minus(ONE, pj.tax);
  // K: what Q × m − F must equal for NPV to be 0, given the investment.
  const k = over(
    minus(over(v.investment, pj.annuity), times(depreciation(pj, v), pj.tax)),
    afterTax,
  );
  const marginNeeded = over(plus(v.fixedCost, k), v.volume);
  return {
    price: plus(v.unitVariableCost, marginNeeded),
    volume: over(plus(v.fixedCost, k), margin(v)),
    unitVariableCost: minus(v.price, marginNeeded),
    fixedCost: minus(times(v.volume, margin(v)), k),
    // The investment also sets the depreciation tax shield: solve NPV(I) = 0 for I.
    investment: over(
      times(times(cashProfit(v), afterTax), pj.annuity),
      minus(ONE, over(times(pj.tax, pj.annuity), pj.life)),
    ),
  };
}

/** NPV with one variable alone up 10%. */
const npvUp = (pj: Project, variable: ProjectSensitivityVariable) =>
  npvOf(pj, {
    ...pj.variables,
    [variable]: times(pj.variables[variable], TEN_PERCENT_UP),
  });

/** A value rounded once to `places` and written without grouping. */
const shown = (value: Exact, places: number) =>
  fixed(roundedUnits(value.numerator * 10n ** BigInt(places), value.denominator), places);
const percent = (value: Exact) => shown(times(value, exact(100n)), 2);

const invalid = (code: ProjectSensitivityRuleCode): ProjectSensitivityInvalid => ({
  status: "invalid",
  issues: [{ path: [], code }],
});

const outOfRange = (coefficient: Exact) =>
  compare(magnitude(coefficient), COEFFICIENT_HIGH) > 0 ||
  compare(magnitude(coefficient), COEFFICIENT_LOW) < 0;

/** MA-40's shown figures and claims from a valid input, or the first whole-set rule it breaks. */
export function projectSensitivityFigures(
  units: ProjectSensitivityUnits,
): ProjectSensitivityFigures | ProjectSensitivityInvalid {
  const pj = project(units);
  const base = pj.variables;
  const npv = npvOf(pj, base);
  if (compare(npv, exact(0n)) <= 0) return invalid("npv_not_positive");
  const ups = Object.fromEntries(
    projectSensitivityVariables.map((variable) => [variable, npvUp(pj, variable)]),
  ) as Variables;
  const coefficients = Object.fromEntries(
    projectSensitivityVariables.map((variable) => [
      variable,
      times(over(minus(ups[variable], npv), npv), PER_STEP),
    ]),
  ) as ProjectSensitivityCoefficients;
  if (projectSensitivityVariables.some((variable) => outOfRange(coefficients[variable])))
    return invalid("sensitivity_out_of_range");
  const critical = breakEvens(pj);
  const rows = projectSensitivityVariables.map((variable) => [
    variable,
    {
      breakEven: shown(critical[variable], 2),
      change: percent(over(minus(critical[variable], base[variable]), base[variable])),
      npvAtTenPercent: shown(ups[variable], 2),
      coefficient: shown(coefficients[variable], 2),
    },
  ]);
  return {
    status: "calculated",
    contributionMargin: shown(margin(base), 2),
    depreciation: shown(depreciation(pj, base), 2),
    operatingCashFlow: shown(operatingCashFlow(pj, base), 2),
    annuityFactor: shown(pj.annuity, 4),
    presentValue: shown(plus(npv, base.investment), 2),
    netPresentValue: shown(npv, 2),
    variables: Object.fromEntries(rows) as ProjectSensitivityFigures["variables"],
    claims: projectSensitivityClaims(coefficients),
  };
}
