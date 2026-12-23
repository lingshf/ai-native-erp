// FAMA-87 (D1332): the server side of MA-40 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `projectSensitivityClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/project-sensitivity.ts) and the demo answer (infra
// demo-ai-project-sensitivity.ts) only read it, with the words of -claim-text.ts.
import type {
  ProjectSensitivityClaims,
  ProjectSensitivityFigures,
  ProjectSensitivityVariable,
  ProjectSensitivityVariableRow,
} from "@erp/core/contracts/project-sensitivity";

export {
  type ProjectSensitivityClaimFigures,
  type ProjectSensitivityClaims,
  type ProjectSensitivityFigures,
  type ProjectSensitivityInput,
  type ProjectSensitivityInvalid,
  type ProjectSensitivityResult,
  type ProjectSensitivityVariable,
  calculateProjectSensitivity,
  projectSensitivityClaimFigures,
  projectSensitivityClaimText,
  projectSensitivityClaimValues,
  projectSensitivityFieldIssues,
  projectSensitivityFieldText,
  projectSensitivityFields,
  projectSensitivityTeaching,
  projectSensitivityVariableList,
  projectSensitivityVariables,
} from "@erp/core/contracts/project-sensitivity";
export { projectSensitivityInputSchema } from "@erp/core/contracts/project-sensitivity-schema";

/**
 * The whitelist (D1332): exactly seven keys. The present value is left out (it is NPV plus the
 * investment) and the eight inputs are only in `input`.
 */
export interface ProjectSensitivityContextResult {
  readonly contributionMargin: string;
  readonly depreciation: string;
  readonly operatingCashFlow: string;
  readonly netPresentValue: string;
  readonly annuityFactor: string;
  readonly variables: Readonly<Record<ProjectSensitivityVariable, ProjectSensitivityVariableRow>>;
  readonly claims: ProjectSensitivityClaims;
}

const variableRow = (row: ProjectSensitivityVariableRow): ProjectSensitivityVariableRow => ({
  breakEven: row.breakEven,
  change: row.change,
  npvAtTenPercent: row.npvAtTenPercent,
  coefficient: row.coefficient,
});

/** The figures the model may see, in the whitelist's order. */
export function projectSensitivityContextResult(
  figures: ProjectSensitivityFigures,
): ProjectSensitivityContextResult {
  const { variables, claims } = figures;
  return {
    contributionMargin: figures.contributionMargin,
    depreciation: figures.depreciation,
    operatingCashFlow: figures.operatingCashFlow,
    netPresentValue: figures.netPresentValue,
    annuityFactor: figures.annuityFactor,
    variables: {
      price: variableRow(variables.price),
      volume: variableRow(variables.volume),
      unitVariableCost: variableRow(variables.unitVariableCost),
      fixedCost: variableRow(variables.fixedCost),
      investment: variableRow(variables.investment),
    },
    claims: {
      runnerUp: claims.runnerUp,
      adverseTen: { kind: claims.adverseTen.kind, variables: [...claims.adverseTen.variables] },
    },
  };
}
