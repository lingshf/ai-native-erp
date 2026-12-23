import {
  type ManagerialStatementAnalysisFigures,
  type ManagerialStatementAnalysisInvalid,
  managerialStatementAnalysisFigures,
} from "./managerial-statement-analysis-calc.ts";
import {
  type ManagerialStatementAnalysisFieldIssue,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisFieldIssues,
  managerialStatementAnalysisUnits,
} from "./managerial-statement-analysis-fields.ts";

// FAMA-89 (D1337): MA-41's managerial statement analysis: from two years' managerial statement
// figures, equity, net profit and the eight ratios of the improved DuPont system, then the chain
// substitution of ROE's change (RNOA → after-tax interest rate → net financial leverage). A
// subpath export of its own (D814): the page calculates in the browser and the
// `managerialStatementAnalysis` interpret scope recomputes on the server with the same code. The
// field rules are -fields.ts, the wire schema -schema.ts, the exact values -exact.ts, the rules
// and shown figures -calc.ts, the claims -claims.ts and the sentences -claim-text.ts. FA-5,
// MA-29 and MA-36 are neither called nor changed.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface ManagerialStatementAnalysisFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ManagerialStatementAnalysisFieldIssue[];
}
export type ManagerialStatementAnalysisResult =
  | ManagerialStatementAnalysisFigures
  | ManagerialStatementAnalysisInvalid
  | ManagerialStatementAnalysisFieldProblems;

/** MA-41's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateManagerialStatementAnalysis(
  input: ManagerialStatementAnalysisInput,
): ManagerialStatementAnalysisResult {
  const issues = managerialStatementAnalysisFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return managerialStatementAnalysisFigures(managerialStatementAnalysisUnits(input));
}

export {
  type ManagerialStatementAnalysisFigures,
  type ManagerialStatementAnalysisInvalid,
  type ManagerialStatementAnalysisRuleCode,
  type ManagerialStatementAnalysisYearFigures,
  managerialStatementAnalysisRuleCodes,
} from "./managerial-statement-analysis-calc.ts";
export {
  type ClaimLanguage,
  type ManagerialStatementAnalysisClaimFigures,
  type ManagerialStatementAnalysisClaimSource,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
  managerialStatementAnalysisGrouped,
  managerialStatementAnalysisMethodText,
  managerialStatementAnalysisTeaching,
} from "./managerial-statement-analysis-claim-text.ts";
export {
  type ManagerialStatementAnalysisClaims,
  type ManagerialStatementAnalysisMainDriver,
  type ManagerialStatementAnalysisSpread,
  managerialStatementAnalysisClaimValues,
} from "./managerial-statement-analysis-claims.ts";
export {
  type ManagerialStatementAnalysisDriver,
  managerialStatementAnalysisDrivers,
} from "./managerial-statement-analysis-exact.ts";
export {
  MANAGERIAL_STATEMENT_ANALYSIS_MAX_TEXT,
  type ManagerialStatementAnalysisField,
  type ManagerialStatementAnalysisFieldCode,
  type ManagerialStatementAnalysisFieldIssue,
  type ManagerialStatementAnalysisInput,
  type ManagerialStatementAnalysisItem,
  type ManagerialStatementAnalysisYear,
  managerialStatementAnalysisField,
  managerialStatementAnalysisFieldIssue,
  managerialStatementAnalysisFieldIssues,
  managerialStatementAnalysisFieldRange,
  managerialStatementAnalysisFieldText,
  managerialStatementAnalysisFields,
  managerialStatementAnalysisItems,
  managerialStatementAnalysisText,
  managerialStatementAnalysisYears,
} from "./managerial-statement-analysis-fields.ts";
