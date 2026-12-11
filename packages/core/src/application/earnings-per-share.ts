import {
  below,
  earningsPerShareBasis,
  earningsPerShareExact,
  earningsPerShareShown,
  type EarningsPerShareInput,
  type PotentialShareId,
} from "@erp/core/contracts/earnings-per-share";

// FAMA-46 (D1135): the server side of FA-23 uses the browser's calculation unchanged, and this is
// the one place each conditional claim of the claim list is decided (S60 rule 23). The demo
// answer, its principles paragraph and the Copilot scope's extra instruction all read
// `earningsPerShareClaims`; none of them decides a claim from the figures again.
export {
  calculateEarningsPerShare,
  type DilutionStepFigures,
  type EarningsPerShareFigures,
  type EarningsPerShareInput,
  type EarningsPerShareResult,
  type PotentialShareId,
} from "@erp/core/contracts/earnings-per-share";
export { earningsPerShareInputSchema } from "@erp/core/contracts/earnings-per-share-schema";

/** Every claim the interpretation may make, each from the exact figures (D1135 ⑤). */
export interface EarningsPerShareClaims {
  readonly basic: string;
  readonly weightedShares: string;
  readonly diluted: string;
  /** Options whose average price is above the exercise price: they enter the trials. */
  readonly entering: readonly PotentialShareId[];
  /** Options whose average price is not above the exercise price: left out of the calculation. */
  readonly outOfMoney: readonly PotentialShareId[];
  /** Items kept because EPS strictly fell, with the EPS after each; only these are dilutive. */
  readonly included: readonly { readonly id: PotentialShareId; readonly epsAfter: string }[];
  /** Items tried and left out because EPS did not fall. */
  readonly antidilutive: readonly PotentialShareId[];
  readonly dilutedBelowBasic: boolean;
  readonly noneDilutive: boolean;
  /** A loss with at least one item tried: every item that lessens the loss per share is out. */
  readonly lossAntidilutive: boolean;
}

/** The claims for an input without field issues. */
export function earningsPerShareClaims(input: EarningsPerShareInput): EarningsPerShareClaims {
  const basis = earningsPerShareBasis(input);
  const exact = earningsPerShareExact(basis);
  const shown = earningsPerShareShown(basis);
  const ids = (keep: (step: (typeof exact.steps)[number]) => boolean) =>
    exact.steps.filter(keep).map(({ id }) => id);
  const included = shown.steps.flatMap(({ id, included, epsAfter }) =>
    included && epsAfter ? [{ id, epsAfter }] : [],
  );
  const anyRanked = exact.steps.some(({ ranked }) => ranked);
  return {
    basic: shown.basic,
    weightedShares: shown.weightedShares,
    diluted: shown.diluted,
    entering: ids(({ id, ranked }) => ranked && id.startsWith("O")),
    outOfMoney: ids(({ ranked }) => !ranked),
    included,
    antidilutive: ids(({ ranked, included }) => ranked && !included),
    dilutedBelowBasic: below(exact.diluted, exact.basic),
    noneDilutive: included.length === 0,
    lossAntidilutive: exact.available.n < 0n && anyRanked,
  };
}
