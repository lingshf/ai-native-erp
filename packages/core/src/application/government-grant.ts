// FAMA-52 (D1173): the server side of FA-26 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `governmentGrantClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/government-grant.ts) and the demo answer (infra demo-ai-government-grant.ts)
// only read it, with the words of government-grant-claim-text.ts.
import type {
  GovernmentGrantAmounts,
  GovernmentGrantClaims,
  GovernmentGrantFigures,
} from "@erp/core/contracts/government-grant";

export {
  type GovernmentGrantAmounts,
  type GovernmentGrantClaims,
  type GovernmentGrantFigures,
  type GovernmentGrantInput,
  type GovernmentGrantResult,
  type GovernmentGrantYear,
  calculateGovernmentGrant,
  governmentGrantClaimText,
  governmentGrantClaimValues,
  governmentGrantFieldIssues,
  governmentGrantResidual,
} from "@erp/core/contracts/government-grant";
export { governmentGrantInputSchema } from "@erp/core/contracts/government-grant-schema";

/** Four of a row's columns: the difference follows from them and is not sent. */
export type GovernmentGrantColumns = Omit<GovernmentGrantAmounts, "difference">;

/** The whitelist (D1173 ④): year 1, the totals, the number of years and the claims; no schedule. */
export interface GovernmentGrantContextResult {
  readonly firstYear: GovernmentGrantColumns;
  readonly totals: GovernmentGrantColumns;
  readonly years: number;
  readonly claims: GovernmentGrantClaims;
}

const columns = (row: GovernmentGrantAmounts): GovernmentGrantColumns => ({
  grossDepreciation: row.grossDepreciation,
  release: row.release,
  grossNet: row.grossNet,
  netDepreciation: row.netDepreciation,
});

/** The figures the model may see, in the whitelist's order. */
export function governmentGrantContextResult(
  figures: GovernmentGrantFigures,
): GovernmentGrantContextResult {
  const [firstYear] = figures.schedule;
  if (!firstYear) throw new RangeError("a life is at least one year");
  return {
    firstYear: columns(firstYear),
    totals: columns(figures.totals),
    years: figures.schedule.length,
    claims: figures.claims,
  };
}
