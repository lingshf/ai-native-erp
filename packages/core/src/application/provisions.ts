// FAMA-48 (D1141): the server side of FA-24 uses the browser's calculation unchanged. Its claims
// are decided once, by `provisionsClaims` in the contracts layer, so the page shares the gate
// with the Copilot instruction (ai-interpret-scopes/provisions.ts) and the demo answer (infra
// demo-ai-provisions.ts); none of them reads the figures to choose what it may say.
import type { ProvisionClaims, ProvisionFigures } from "@erp/core/contracts/provisions";

export {
  calculateProvision,
  type ProvisionBasis,
  type ProvisionClaims,
  type ProvisionClassification,
  type ProvisionFigures,
  type ProvisionInput,
  type ProvisionResult,
  percentText,
  provisionsClaims,
} from "@erp/core/contracts/provisions";
export { provisionInputSchema } from "@erp/core/contracts/provisions-schema";

/** The whitelist (D1141 ④): the page's figures without their `status`. */
export type ProvisionContextResult = Omit<ProvisionFigures, "status">;

export const provisionContextResult = (figures: ProvisionFigures): ProvisionContextResult => ({
  classification: figures.classification,
  basis: figures.basis,
  bestEstimate: figures.bestEstimate,
  carrying: figures.carrying,
  firstYearInterest: figures.firstYearInterest,
  reimbursementAsset: figures.reimbursementAsset,
});

const tierClaim = {
  recognise: (p: string) =>
    `The likelihood of an outflow, ${p}%, is above 50%: it is probable, so a provision is recognised.`,
  disclose: (p: string) =>
    `The likelihood of an outflow, ${p}%, is above 5% and at most 50%: no provision is recognised; it is disclosed as a contingent liability.`,
  none: (p: string) =>
    `The likelihood of an outflow, ${p}%, is at most 5%: it is remote, so it is neither recognised nor disclosed.`,
} as const satisfies Record<ProvisionClaims["classification"], (p: string) => string>;

const basisClaim = {
  mostLikely: (e: string) =>
    `The best estimate ${e} is the most likely outcome (a simplification: not adjusted under IAS 37 paragraph 40).`,
  expectedValue: (e: string) => `The best estimate ${e} is the expected value of the outcomes.`,
  midpoint: (e: string) =>
    `The best estimate ${e} is the midpoint of the range, each point in which is as likely as any other.`,
} as const satisfies Record<ProvisionClaims["basis"], (e: string) => string>;

/**
 * The best estimate's basis. AUDIT-12 FA24-3 (D1161): when the outflow is remote nothing is
 * measured (IAS 37.86, CAS 13 article 14), so E is said to be shown for reference only.
 */
const basisSentence = (claims: ProvisionClaims) => {
  if (claims.classification === "none")
    return `As the outflow is remote, no best estimate needs to be measured; the ${claims.bestEstimate} computed here is shown for reference only.`;
  return claims.degenerateRange
    ? `The low and high ends of the range are equal, so the amount is certain: the best estimate is ${claims.bestEstimate}.`
    : basisClaim[claims.basis](claims.bestEstimate);
};

/**
 * The claims this result allows as English sentences, in the answer's order, each from one field
 * of `provisionsClaims` and nothing else; the demo's English answer says the same sentences.
 */
export function provisionsClaimSentences(claims: ProvisionClaims): string[] {
  return [
    tierClaim[claims.classification](claims.likelihood),
    basisSentence(claims),
    claims.discounted &&
      `Measured at present value, the carrying amount ${claims.discounted.carrying} is below the best estimate; the first year's interest is ${claims.discounted.firstYearInterest}.`,
    claims.discountNoEffect &&
      `Measured at present value, but discounting does not change the amount at cent precision: the carrying amount is ${claims.discountNoEffect.carrying}, the same as the best estimate; the first year's interest is ${claims.discountNoEffect.firstYearInterest}.`,
    claims.undiscounted && "It is not discounted, so there is no interest to recognise.",
    claims.reimbursementAsset &&
      `The reimbursement is virtually certain: an asset of ${claims.reimbursementAsset} is recognised separately and not deducted from the provision.`,
    claims.reimbursementCapped &&
      "The reimbursement asset is capped at the provision's carrying amount.",
  ].filter((claim): claim is string => typeof claim === "string");
}
