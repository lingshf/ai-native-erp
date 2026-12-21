// FAMA-78 (D1312): the server side of MA-35 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `optionValuationClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/option-valuation.ts) and the demo answer (infra demo-ai-option-valuation.ts)
// only read it, with the words of -claim-text.ts.
import type {
  OptionValuationClaims,
  OptionValuationFigures,
  OptionValuationRow,
} from "@erp/core/contracts/option-valuation";

export {
  calculateOptionValuation,
  type OptionValuationClaims,
  type OptionValuationFigures,
  type OptionValuationInput,
  type OptionValuationInvalid,
  type OptionValuationResult,
  optionValuationClaimFigures,
  optionValuationClaimInputs,
  optionValuationClaimText,
  optionValuationClaimValues,
  optionValuationFieldIssues,
  optionValuationFieldText,
  optionValuationRows,
  optionValuationTeaching,
} from "@erp/core/contracts/option-valuation";
export { optionValuationInputSchema } from "@erp/core/contracts/option-valuation-schema";

/** The whitelist (D1312): exactly the eleven figures and the two claims; no status. */
export type OptionValuationContextResult = Readonly<Record<OptionValuationRow, string>> & {
  readonly claims: OptionValuationClaims;
};

/** The figures the model may see, in the whitelist's order. */
export function optionValuationContextResult(
  figures: OptionValuationFigures,
): OptionValuationContextResult {
  const { claims } = figures;
  return {
    upPrice: figures.upPrice,
    downPrice: figures.downPrice,
    upPayoff: figures.upPayoff,
    downPayoff: figures.downPayoff,
    hedgeRatio: figures.hedgeRatio,
    borrowing: figures.borrowing,
    callValue: figures.callValue,
    upProbability: figures.upProbability,
    putValue: figures.putValue,
    intrinsicValue: figures.intrinsicValue,
    timeValue: figures.timeValue,
    claims: { moneyness: claims.moneyness, timeValue: claims.timeValue },
  };
}
