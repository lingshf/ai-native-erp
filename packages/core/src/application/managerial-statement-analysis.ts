// FAMA-89 (D1337): the server side of MA-41 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `managerialStatementAnalysisClaims` in the
// contracts layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/managerial-statement-analysis.ts) and the demo answer (infra
// demo-ai-managerial-statement-analysis.ts) only read it, with the words of -claim-text.ts.
import type {
  ManagerialStatementAnalysisClaims,
  ManagerialStatementAnalysisDriver,
  ManagerialStatementAnalysisFigures,
  ManagerialStatementAnalysisYearFigures,
} from "@erp/core/contracts/managerial-statement-analysis";

export {
  type ManagerialStatementAnalysisClaimFigures,
  type ManagerialStatementAnalysisClaims,
  type ManagerialStatementAnalysisFigures,
  type ManagerialStatementAnalysisInput,
  type ManagerialStatementAnalysisInvalid,
  type ManagerialStatementAnalysisResult,
  calculateManagerialStatementAnalysis,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
  managerialStatementAnalysisClaimValues,
  managerialStatementAnalysisFieldIssues,
  managerialStatementAnalysisFields,
  managerialStatementAnalysisMethodText,
  managerialStatementAnalysisTeaching,
} from "@erp/core/contracts/managerial-statement-analysis";
export { managerialStatementAnalysisInputSchema } from "@erp/core/contracts/managerial-statement-analysis-schema";

/**
 * The whitelist (D1337): exactly five keys. Each year's ten shown values, F1 and F2, the three
 * effects with their total, and the claims; the ten inputs are only in `input`.
 */
export interface ManagerialStatementAnalysisContextResult {
  readonly prior: ManagerialStatementAnalysisYearFigures;
  readonly current: ManagerialStatementAnalysisYearFigures;
  readonly steps: { readonly afterOperating: string; readonly afterInterestRate: string };
  readonly effects: Readonly<Record<ManagerialStatementAnalysisDriver | "total", string>>;
  readonly claims: ManagerialStatementAnalysisClaims;
}

const yearFigures = (
  year: ManagerialStatementAnalysisYearFigures,
): ManagerialStatementAnalysisYearFigures => ({
  equity: year.equity,
  netProfit: year.netProfit,
  operatingMargin: year.operatingMargin,
  turnover: year.turnover,
  returnOnNetOperatingAssets: year.returnOnNetOperatingAssets,
  interestRate: year.interestRate,
  spread: year.spread,
  leverage: year.leverage,
  leverageContribution: year.leverageContribution,
  returnOnEquity: year.returnOnEquity,
});

/** The figures the model may see, in the whitelist's order. */
export function managerialStatementAnalysisContextResult(
  figures: ManagerialStatementAnalysisFigures,
): ManagerialStatementAnalysisContextResult {
  const { steps, effects, claims } = figures;
  return {
    prior: yearFigures(figures.prior),
    current: yearFigures(figures.current),
    steps: { afterOperating: steps.afterOperating, afterInterestRate: steps.afterInterestRate },
    effects: {
      operating: effects.operating,
      interestRate: effects.interestRate,
      leverage: effects.leverage,
      total: effects.total,
    },
    claims: { spread: claims.spread, mainDriver: claims.mainDriver },
  };
}
