import {
  type CapitalStructureFigures,
  type CapitalStructureInvalid,
  capitalStructureBestPlans,
  capitalStructureFigures,
} from "./capital-structure-calc.ts";
import {
  type CapitalStructureFieldIssue,
  type CapitalStructureInput,
  capitalStructureFieldIssues,
  capitalStructureUnits,
} from "./capital-structure-fields.ts";

// FAMA-99 (D1365): MA-46's capital structure decision: from EBIT, the tax rate, the risk-free
// rate and the market return, and each of three plans' debt, pre-tax cost of debt and beta, each
// plan's cost of equity, equity value, enterprise value and weighted average cost of capital, and
// which plan both methods choose. A subpath export of its own (D814): the page calculates in the
// browser and the `capitalStructure` interpret scope recomputes on the server with the same code.
// The field rules are -fields.ts, the wire schema -schema.ts, the rules and shown figures
// -calc.ts, the claims -claims.ts and the sentences -claim-text.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface CapitalStructureFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly CapitalStructureFieldIssue[];
}
export type CapitalStructureResult =
  | CapitalStructureFigures
  | CapitalStructureInvalid
  | CapitalStructureFieldProblems;

/** MA-46's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateCapitalStructure(input: CapitalStructureInput): CapitalStructureResult {
  const issues = capitalStructureFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return capitalStructureFigures(capitalStructureUnits(input));
}

/** The plans tied on the exactly highest enterprise value, for naming a tie; valid input only. */
export const capitalStructureTiedPlans = (input: CapitalStructureInput) =>
  capitalStructureBestPlans(capitalStructureUnits(input));

export {
  type CapitalStructureFigures,
  type CapitalStructureInvalid,
  type CapitalStructurePlanFigures,
  type CapitalStructureRuleCode,
  capitalStructureRuleCodes,
} from "./capital-structure-calc.ts";
export {
  type CapitalStructureClaimFigures,
  type CapitalStructureClaimSource,
  type ClaimLanguage,
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureCloseText,
  capitalStructureFactsText,
  capitalStructureMethodText,
  capitalStructureTeaching,
} from "./capital-structure-claim-text.ts";
export {
  type CapitalStructureBest,
  type CapitalStructureClaims,
  type CapitalStructureLeverage,
  type CapitalStructurePlan,
  capitalStructureClaimValues,
  capitalStructurePlans,
} from "./capital-structure-claims.ts";
export {
  CAPITAL_STRUCTURE_MAX_TEXT,
  type CapitalStructureField,
  type CapitalStructureFieldCode,
  type CapitalStructureFieldGroup,
  type CapitalStructureFieldIssue,
  type CapitalStructureInput,
  capitalStructureFieldGroups,
  capitalStructureFieldIssue,
  capitalStructureFieldIssues,
  capitalStructureFieldRange,
  capitalStructureFieldText,
  capitalStructureFields,
  capitalStructureText,
} from "./capital-structure-fields.ts";
