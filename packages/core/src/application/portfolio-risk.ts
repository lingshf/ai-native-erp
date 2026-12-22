// FAMA-83 (D1322): the server side of MA-38 uses the browser's calculation unchanged. Its claim is
// decided once, inside the calculation, by `portfolioRiskClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/portfolio-risk.ts) and the demo answer (infra demo-ai-portfolio-risk.ts)
// only read it, with the words of -claim-text.ts.
import type {
  PortfolioRiskClaims,
  PortfolioRiskFigures,
  PortfolioRiskRow,
} from "@erp/core/contracts/portfolio-risk";

export {
  calculatePortfolioRisk,
  type PortfolioRiskClaimFigures,
  type PortfolioRiskClaims,
  type PortfolioRiskFigures,
  type PortfolioRiskInput,
  type PortfolioRiskResult,
  portfolioRiskClaimFigures,
  portfolioRiskClaimText,
  portfolioRiskClaimValues,
  portfolioRiskFieldIssues,
  portfolioRiskFieldText,
  portfolioRiskRows,
  portfolioRiskTeaching,
} from "@erp/core/contracts/portfolio-risk";
export { portfolioRiskInputSchema } from "@erp/core/contracts/portfolio-risk-schema";

/** The whitelist (D1322): exactly the four figures and the one claim; no status. */
export type PortfolioRiskContextResult = Readonly<Record<PortfolioRiskRow, string>> & {
  readonly claims: PortfolioRiskClaims;
};

/** The figures the model may see, in the whitelist's order. */
export function portfolioRiskContextResult(
  figures: PortfolioRiskFigures,
): PortfolioRiskContextResult {
  return {
    weightB: figures.weightB,
    portfolioReturn: figures.portfolioReturn,
    portfolioStdDev: figures.portfolioStdDev,
    weightedStdDev: figures.weightedStdDev,
    claims: { diversification: figures.claims.diversification },
  };
}
