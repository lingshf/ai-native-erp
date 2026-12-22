// FAMA-81 (D1319): the server side of MA-37 uses the browser's calculation unchanged. Its claim is
// decided once, inside the calculation, by `shortTermFinancingClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/short-term-financing.ts) and the demo answer (infra
// demo-ai-short-term-financing.ts) only read it, with the words of -claim-text.ts.
import type {
  ShortTermFinancingClaims,
  ShortTermFinancingFigures,
  ShortTermFinancingRow,
} from "@erp/core/contracts/short-term-financing";

export {
  calculateShortTermFinancing,
  type ShortTermFinancingClaimFigures,
  type ShortTermFinancingClaims,
  type ShortTermFinancingFigures,
  type ShortTermFinancingInput,
  type ShortTermFinancingInvalid,
  type ShortTermFinancingResult,
  shortTermFinancingClaimFigures,
  shortTermFinancingClaimText,
  shortTermFinancingClaimValues,
  shortTermFinancingFieldIssues,
  shortTermFinancingFieldText,
  shortTermFinancingRows,
  shortTermFinancingTeaching,
} from "@erp/core/contracts/short-term-financing";
export { shortTermFinancingInputSchema } from "@erp/core/contracts/short-term-financing-schema";

/** The whitelist (D1319): exactly the three figures and the one claim; no status. */
export type ShortTermFinancingContextResult = Readonly<Record<ShortTermFinancingRow, string>> & {
  readonly claims: ShortTermFinancingClaims;
};

/** The figures the model may see, in the whitelist's order. */
export function shortTermFinancingContextResult(
  figures: ShortTermFinancingFigures,
): ShortTermFinancingContextResult {
  return {
    forgoCost: figures.forgoCost,
    usableShare: figures.usableShare,
    effectiveLoanRate: figures.effectiveLoanRate,
    claims: { financing: figures.claims.financing },
  };
}
