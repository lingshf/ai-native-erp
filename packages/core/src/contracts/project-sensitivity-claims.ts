import { compare, type Exact, exact, magnitude } from "./project-sensitivity-exact.ts";
import { PERCENT_UNITS } from "./project-sensitivity-fields.ts";

// FAMA-87 (D1332 ⑤, S63 rules 23, 27 and 31): the one place MA-40's claims are decided. The
// calculation (project-sensitivity-calc.ts) calls it once with the exact coefficients and puts the
// answer in `result.claims`; the page, the demo answer and the Copilot instruction only read it.
// Both claims compare exact coefficients, never the shown ones: g′ shows 10.00 yet is robust.

/** The five variables in the fixed order of the tables and of the adverse list. */
export const projectSensitivityVariables = [
  "price",
  "volume",
  "unitVariableCost",
  "fixedCost",
  "investment",
] as const;
export type ProjectSensitivityVariable = (typeof projectSensitivityVariables)[number];

/** Each variable's change, in hundredths of a percent: +10%. */
export const SENSITIVITY_STEP = 1_000n;
/** |coefficient| ≥ 100% ÷ 10% = 10: a 10% adverse change alone leaves NPV at most 0. */
const ADVERSE_TEN = exact(PERCENT_UNITS, SENSITIVITY_STEP);

/** The claims' values. */
export const projectSensitivityClaimValues = {
  runnerUp: ["volume", "unitVariableCost", "tie"],
  adverseTen: ["fragile", "robust"],
} as const;
export type ProjectSensitivityRunnerUp = (typeof projectSensitivityClaimValues)["runnerUp"][number];
export type ProjectSensitivityAdverseKind =
  (typeof projectSensitivityClaimValues)["adverseTen"][number];

/** What may be said about one result: which variable ranks second; which 10% change is fatal. */
export interface ProjectSensitivityClaims {
  readonly runnerUp: ProjectSensitivityRunnerUp;
  readonly adverseTen: {
    readonly kind: ProjectSensitivityAdverseKind;
    /** In the fixed order; empty exactly when `robust`. */
    readonly variables: readonly ProjectSensitivityVariable[];
  };
}

export type ProjectSensitivityCoefficients = Readonly<Record<ProjectSensitivityVariable, Exact>>;

/**
 * The second most sensitive variable by exact |coefficient|. Price always ranks first and volume
 * always outranks fixed cost and investment (the task book's proof, checked by the PO's script),
 * so second place is volume or unit variable cost, or both tied when p = 2v.
 */
function runnerUp(coefficients: ProjectSensitivityCoefficients): ProjectSensitivityRunnerUp {
  const [first, second] = projectSensitivityVariables
    .filter((variable) => variable !== "price")
    .map((variable) => ({ variable, size: magnitude(coefficients[variable]) }))
    .sort((a, b) => compare(b.size, a.size));
  if (!first || !second) throw new Error("four variables besides price");
  if (compare(first.size, second.size) === 0) return "tie";
  if (first.variable === "volume" || first.variable === "unitVariableCost") return first.variable;
  throw new Error(`volume always outranks ${first.variable}`);
}

/** S63 rule 27: MA-40's claim gate, for input that keeps both whole-set rules. */
export function projectSensitivityClaims(
  coefficients: ProjectSensitivityCoefficients,
): ProjectSensitivityClaims {
  const variables = projectSensitivityVariables.filter(
    (variable) => compare(magnitude(coefficients[variable]), ADVERSE_TEN) >= 0,
  );
  return {
    runnerUp: runnerUp(coefficients),
    adverseTen: { kind: variables.length ? "fragile" : "robust", variables },
  };
}
