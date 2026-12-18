// FAMA-70 (D1278): the server side of MA-29 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `fundingNeedForecastClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/funding-need-forecast.ts) and the demo answer (infra
// demo-ai-funding-need-forecast.ts) only read it, with the words of -claim-text.ts.
import type {
  FundingNeedForecastClaims,
  FundingNeedForecastFigures,
} from "@erp/core/contracts/funding-need-forecast";

export {
  calculateFundingNeedForecast,
  type FundingNeedForecastClaims,
  type FundingNeedForecastFigures,
  type FundingNeedForecastInput,
  type FundingNeedForecastInvalid,
  type FundingNeedForecastResult,
  fundingNeedForecastClaimFigures,
  fundingNeedForecastClaimText,
  fundingNeedForecastClaimValues,
  fundingNeedForecastFieldIssues,
  fundingNeedForecastFieldText,
  fundingNeedForecastTeaching,
} from "@erp/core/contracts/funding-need-forecast";
export { fundingNeedForecastInputSchema } from "@erp/core/contracts/funding-need-forecast-schema";

/** The whitelist (D1278): exactly seven keys, the claims exactly three; no status. */
export interface FundingNeedForecastContextResult {
  readonly salesChange: string;
  readonly operatingAssetIncrease: string;
  readonly operatingLiabilityIncrease: string;
  readonly totalFinancingNeed: string;
  readonly retainedEarningsIncrease: string;
  readonly externalFinancing: string;
  readonly claims: FundingNeedForecastClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function fundingNeedForecastContextResult(
  figures: FundingNeedForecastFigures,
): FundingNeedForecastContextResult {
  const { claims } = figures;
  return {
    salesChange: figures.salesChange,
    operatingAssetIncrease: figures.operatingAssetIncrease,
    operatingLiabilityIncrease: figures.operatingLiabilityIncrease,
    totalFinancingNeed: figures.totalFinancingNeed,
    retainedEarningsIncrease: figures.retainedEarningsIncrease,
    externalFinancing: figures.externalFinancing,
    claims: { sales: claims.sales, financing: claims.financing, offsets: claims.offsets },
  };
}
