// FAMA-63 (D1251): the server side of FA-32 uses the browser's calculation unchanged. Its claim
// is decided once, inside the calculation, by `fxStatementTranslationClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/fx-statement-translation.ts) and the demo answer (infra
// demo-ai-fx-statement-translation.ts) only read it, with the words of -claim-text.ts.
import type {
  FxStatementTranslationClaims,
  FxStatementTranslationFigures,
} from "@erp/core/contracts/fx-statement-translation";

export {
  calculateFxStatementTranslation,
  type FxStatementTranslationClaims,
  type FxStatementTranslationFigures,
  type FxStatementTranslationInput,
  type FxStatementTranslationResult,
  fxStatementTranslationClaimText,
  fxStatementTranslationClaimValues,
  fxStatementTranslationClosingText,
  fxStatementTranslationFieldIssues,
  fxStatementTranslationNetProfitText,
  fxStatementTranslationPrinciple,
  fxStatementTranslationProfitSign,
} from "@erp/core/contracts/fx-statement-translation";
export { fxStatementTranslationInputSchema } from "@erp/core/contracts/fx-statement-translation-schema";

/**
 * The whitelist (D1251): exactly eight keys, the claims exactly one; no status, no
 * foreign-currency comparison and no owners' equity.
 */
export interface FxStatementTranslationContextResult {
  readonly assets: string;
  readonly liabilities: string;
  readonly paidInCapital: string;
  readonly netProfit: string;
  readonly closingRetainedEarnings: string;
  readonly closingTranslationDifference: string;
  readonly translationDifference: string;
  readonly claims: FxStatementTranslationClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function fxStatementTranslationContextResult(
  figures: FxStatementTranslationFigures,
): FxStatementTranslationContextResult {
  return {
    assets: figures.assets,
    liabilities: figures.liabilities,
    paidInCapital: figures.paidInCapital,
    netProfit: figures.netProfit,
    closingRetainedEarnings: figures.closingRetainedEarnings,
    closingTranslationDifference: figures.closingTranslationDifference,
    translationDifference: figures.translationDifference,
    claims: { differenceSign: figures.claims.differenceSign },
  };
}
