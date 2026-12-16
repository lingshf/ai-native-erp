// FAMA-62 (D1240): the server side of FA-31 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `nonmonetaryExchangeClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/nonmonetary-exchange.ts) and the demo answer (infra
// demo-ai-nonmonetary-exchange.ts) only read it, with the words of -claim-text.ts.
import type {
  NonmonetaryExchangeBasis,
  NonmonetaryExchangeClaims,
  NonmonetaryExchangeFigures,
  NonmonetaryExchangeMeasure,
} from "@erp/core/contracts/nonmonetary-exchange";

export {
  calculateNonmonetaryExchange,
  type NonmonetaryExchangeClaims,
  type NonmonetaryExchangeFigures,
  type NonmonetaryExchangeInput,
  type NonmonetaryExchangeInvalid,
  type NonmonetaryExchangeResult,
  nonmonetaryExchangeClaimFigures,
  nonmonetaryExchangeClaimText,
  nonmonetaryExchangeClaimValues,
  nonmonetaryExchangeFieldIssues,
  nonmonetaryExchangePrinciple,
  nonmonetaryExchangeRatioText,
} from "@erp/core/contracts/nonmonetary-exchange";
export { nonmonetaryExchangeInputSchema } from "@erp/core/contracts/nonmonetary-exchange-schema";

/**
 * The whitelist (D1240): exactly six keys; `alternative` is null or exactly two keys and the
 * claims exactly two; no status, no entry and no total.
 */
export interface NonmonetaryExchangeContextResult {
  readonly basis: NonmonetaryExchangeBasis;
  readonly bootRatio: string;
  readonly cost: string;
  readonly gain: string;
  readonly alternative: NonmonetaryExchangeMeasure | null;
  readonly claims: NonmonetaryExchangeClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function nonmonetaryExchangeContextResult(
  figures: NonmonetaryExchangeFigures,
): NonmonetaryExchangeContextResult {
  const { alternative, claims } = figures;
  return {
    basis: figures.basis,
    bootRatio: figures.bootRatio,
    cost: figures.cost,
    gain: figures.gain,
    alternative: alternative ? { cost: alternative.cost, gain: alternative.gain } : null,
    claims: { basis: claims.basis, gainLoss: claims.gainLoss },
  };
}
