// FAMA-80 (D1316): the server side of MA-36 uses the browser's calculation unchanged. Its claim is
// decided once, inside the calculation, by `sustainableGrowthClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/sustainable-growth.ts) and the demo answer (infra
// demo-ai-sustainable-growth.ts) only read it, with the words of -claim-text.ts.
import type {
  SustainableGrowthClaims,
  SustainableGrowthFigures,
  SustainableGrowthRow,
} from "@erp/core/contracts/sustainable-growth";

export {
  calculateSustainableGrowth,
  type SustainableGrowthClaims,
  type SustainableGrowthFigures,
  type SustainableGrowthInput,
  type SustainableGrowthInvalid,
  type SustainableGrowthResult,
  sustainableGrowthClaimFigures,
  sustainableGrowthClaimInputs,
  sustainableGrowthClaimText,
  sustainableGrowthClaimValues,
  sustainableGrowthFieldIssues,
  sustainableGrowthFieldText,
  sustainableGrowthRows,
  sustainableGrowthTeaching,
} from "@erp/core/contracts/sustainable-growth";
export { sustainableGrowthInputSchema } from "@erp/core/contracts/sustainable-growth-schema";

/** The whitelist (D1316): exactly the three figures and the one claim; no status. */
export type SustainableGrowthContextResult = Readonly<Record<SustainableGrowthRow, string>> & {
  readonly claims: SustainableGrowthClaims;
};

/** The figures the model may see, in the whitelist's order. */
export function sustainableGrowthContextResult(
  figures: SustainableGrowthFigures,
): SustainableGrowthContextResult {
  return {
    returnOnEquity: figures.returnOnEquity,
    sustainableGrowth: figures.sustainableGrowth,
    requiredRetention: figures.requiredRetention,
    claims: { gap: figures.claims.gap },
  };
}
