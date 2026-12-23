import {
  type DefinedBenefitPlanFigures,
  type DefinedBenefitPlanInvalid,
  definedBenefitPlanFigures,
  definedBenefitPlanRuleCodes,
} from "./defined-benefit-plan-calc.ts";
import {
  type DefinedBenefitPlanFieldIssue,
  type DefinedBenefitPlanInput,
  definedBenefitPlanFieldIssues,
  definedBenefitPlanUnits,
} from "./defined-benefit-plan-fields.ts";

// FAMA-84 (D1326): FA-41's defined benefit plan for one period: net interest, profit or loss,
// remeasurements in other comprehensive income and the closing net liability. A subpath export
// of its own (D814): the page calculates in the browser and the `definedBenefitPlan` interpret
// scope recomputes on the server with the same code. The field rules are -fields.ts, the wire
// schema -schema.ts, the calculation and whole-set rules -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface DefinedBenefitPlanFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly DefinedBenefitPlanFieldIssue[];
}
export type DefinedBenefitPlanResult =
  | DefinedBenefitPlanFigures
  | DefinedBenefitPlanInvalid
  | DefinedBenefitPlanFieldProblems;

/** FA-41's figures and claim; or the first whole-set rule broken; or the field problems. */
export function calculateDefinedBenefitPlan(
  input: DefinedBenefitPlanInput,
): DefinedBenefitPlanResult {
  const issues = definedBenefitPlanFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = definedBenefitPlanUnits(input);
  const codes = definedBenefitPlanRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return definedBenefitPlanFigures(units);
}

export type {
  DefinedBenefitPlanFigures,
  DefinedBenefitPlanInvalid,
  DefinedBenefitPlanRuleCode,
} from "./defined-benefit-plan-calc.ts";
export {
  type ClaimLanguage,
  type DefinedBenefitPlanClaimFigures,
  type DefinedBenefitPlanClaimSource,
  type DefinedBenefitPlanDirection,
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
  definedBenefitPlanTeaching,
} from "./defined-benefit-plan-claim-text.ts";
export {
  type DefinedBenefitPlanClaims,
  type DefinedBenefitPlanRemeasurement,
  definedBenefitPlanClaimValues,
} from "./defined-benefit-plan-claims.ts";
export {
  DEFINED_BENEFIT_PLAN_MAX_TEXT,
  type DefinedBenefitPlanField,
  type DefinedBenefitPlanFieldCode,
  type DefinedBenefitPlanFieldIssue,
  type DefinedBenefitPlanInput,
  definedBenefitPlanFieldIssue,
  definedBenefitPlanFieldIssues,
  definedBenefitPlanFieldRange,
  definedBenefitPlanFieldText,
  definedBenefitPlanFieldUnits,
  definedBenefitPlanFields,
  definedBenefitPlanText,
} from "./defined-benefit-plan-fields.ts";
