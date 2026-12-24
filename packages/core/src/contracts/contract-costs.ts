import {
  type ContractCostsFigures,
  type ContractCostsInvalid,
  contractCostsFigures,
  contractCostsRuleCodes,
} from "./contract-costs-calc.ts";
import {
  type ContractCostsFieldIssue,
  type ContractCostsInput,
  contractCostsFieldIssues,
  contractCostsUnits,
} from "./contract-costs-fields.ts";

// FAMA-96 (D1361): FA-47's costs of obtaining and fulfilling a contract: which costs are an asset
// and which are expensed, their straight-line amortisation over one period, and one impairment
// test of both carrying amounts together against the consideration left less the costs to come.
// It only calculates; nothing is posted. A subpath export of its own (D814): the page calculates
// in the browser and the `contractCosts` interpret scope recomputes on the server with the same
// code. The field rules are -fields.ts, the wire schema -schema.ts, the calculation and the
// whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface ContractCostsFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ContractCostsFieldIssue[];
}
export type ContractCostsResult =
  | ContractCostsFigures
  | ContractCostsInvalid
  | ContractCostsFieldProblems;

/** FA-47's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateContractCosts(input: ContractCostsInput): ContractCostsResult {
  const issues = contractCostsFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = contractCostsUnits(input);
  const codes = contractCostsRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return contractCostsFigures(units);
}

export type {
  ContractCostsFigures,
  ContractCostsInvalid,
  ContractCostsRuleCode,
} from "./contract-costs-calc.ts";
export {
  type ClaimLanguage,
  type ContractCostsClaimFigures,
  type ContractCostsClaimSource,
  contractCostsClaimFigures,
  contractCostsClaimText,
  contractCostsFactsText,
  contractCostsMethodText,
  contractCostsTeaching,
  contractCostsTotalText,
} from "./contract-costs-claim-text.ts";
export {
  type ContractCostsClaims,
  type ContractCostsExpedient,
  type ContractCostsImpairment,
  contractCostsClaimValues,
} from "./contract-costs-claims.ts";
export {
  CONTRACT_COSTS_MAX_TEXT,
  type ContractCostsField,
  type ContractCostsFieldCode,
  type ContractCostsFieldIssue,
  type ContractCostsInput,
  contractCostsFieldGroups,
  contractCostsFieldIssue,
  contractCostsFieldIssues,
  contractCostsFieldRange,
  contractCostsFieldText,
  contractCostsFieldWhole,
  contractCostsFields,
  contractCostsText,
} from "./contract-costs-fields.ts";
