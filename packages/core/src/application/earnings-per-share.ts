// FAMA-46 (D1135): the server side of FA-23 uses the browser's calculation unchanged, and
// `earningsPerShareClaims` is the one place each conditional claim of the claim list is decided
// (S60 rule 23). AUDIT-02 (D1144) moved it to the contract so the page reads it too; the demo
// answer, its principles paragraph and the Copilot scope's extra instruction still import it here.
export {
  calculateEarningsPerShare,
  type DilutionStepFigures,
  type EarningsPerShareClaims,
  type EarningsPerShareFigures,
  type EarningsPerShareInput,
  type EarningsPerShareResult,
  earningsPerShareClaims,
  type PotentialShareId,
} from "@erp/core/contracts/earnings-per-share";
export { earningsPerShareInputSchema } from "@erp/core/contracts/earnings-per-share-schema";
