// FAMA-75 (D1309): the server side of FA-38 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `lessorLeaseClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/lessor-lease.ts) and the demo answer (infra demo-ai-lessor-lease.ts) only
// read it, with the words of -claim-text.ts. The schedule (up to 60 rows) never reaches the model.
import type {
  LessorLeaseClaims,
  LessorLeaseClassification,
  LessorLeaseFigures,
} from "@erp/core/contracts/lessor-lease";

export {
  calculateLessorLease,
  type LessorLeaseClaims,
  type LessorLeaseClassification,
  type LessorLeaseFigures,
  type LessorLeaseInput,
  type LessorLeaseInvalid,
  type LessorLeaseResult,
  lessorLeaseClaimFigures,
  lessorLeaseClaimInputs,
  lessorLeaseClaimText,
  lessorLeaseClaimValues,
  lessorLeaseDetailText,
  lessorLeaseFieldIssues,
  lessorLeaseFieldText,
  lessorLeaseTeaching,
} from "@erp/core/contracts/lessor-lease";
export { lessorLeaseInputSchema } from "@erp/core/contracts/lessor-lease-schema";

/** The whitelist (D1309): exactly nine keys, the claims exactly two; no status, no schedule. */
export interface LessorLeaseContextResult {
  readonly receiptsPresentValue: string;
  readonly fairValue: string;
  readonly classification: LessorLeaseClassification;
  readonly grossInvestment: string | null;
  readonly netInvestment: string | null;
  readonly unearnedFinanceIncome: string | null;
  readonly firstPeriodInterest: string | null;
  readonly totalRentalIncome: string;
  readonly claims: LessorLeaseClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function lessorLeaseContextResult(figures: LessorLeaseFigures): LessorLeaseContextResult {
  const { claims } = figures;
  return {
    receiptsPresentValue: figures.receiptsPresentValue,
    fairValue: figures.fairValue,
    classification: figures.classification,
    grossInvestment: figures.grossInvestment,
    netInvestment: figures.netInvestment,
    unearnedFinanceIncome: figures.unearnedFinanceIncome,
    firstPeriodInterest: figures.firstPeriodInterest,
    totalRentalIncome: figures.totalRentalIncome,
    claims: { term: claims.term, presentValue: claims.presentValue },
  };
}
