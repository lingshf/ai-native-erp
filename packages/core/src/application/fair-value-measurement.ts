// FAMA-82 (D1321): the server side of FA-40 uses the browser's calculation unchanged. Its claim is
// decided once, inside the calculation, by `fairValueMeasurementClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/fair-value-measurement.ts) and the demo answer (infra
// demo-ai-fair-value-measurement.ts) only read it, with the words of -claim-text.ts.
import type {
  FairValueMeasurementClaims,
  FairValueMeasurementFigures,
  FairValueMeasurementMarket,
} from "@erp/core/contracts/fair-value-measurement";

export {
  calculateFairValueMeasurement,
  type FairValueMeasurementClaimFigures,
  type FairValueMeasurementClaims,
  type FairValueMeasurementFigures,
  type FairValueMeasurementInput,
  type FairValueMeasurementInvalid,
  type FairValueMeasurementResult,
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
  fairValueMeasurementClaimValues,
  fairValueMeasurementFieldIssues,
  fairValueMeasurementFieldText,
  fairValueMeasurementTeaching,
} from "@erp/core/contracts/fair-value-measurement";
export { fairValueMeasurementInputSchema } from "@erp/core/contracts/fair-value-measurement-schema";

/** The whitelist (D1321): exactly the five amounts, the market used and the one claim; no status. */
export interface FairValueMeasurementContextResult {
  readonly netA: string;
  readonly netB: string;
  readonly priceLessTransportA: string;
  readonly priceLessTransportB: string;
  readonly fairValue: string;
  readonly market: FairValueMeasurementMarket;
  readonly claims: FairValueMeasurementClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function fairValueMeasurementContextResult(
  figures: FairValueMeasurementFigures,
): FairValueMeasurementContextResult {
  return {
    netA: figures.netA,
    netB: figures.netB,
    priceLessTransportA: figures.priceLessTransportA,
    priceLessTransportB: figures.priceLessTransportB,
    fairValue: figures.fairValue,
    market: figures.market,
    claims: { basis: figures.claims.basis },
  };
}
