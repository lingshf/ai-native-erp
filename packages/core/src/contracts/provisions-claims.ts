import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";
import type { ProvisionInput } from "./provisions.ts";
import {
  type ProvisionBasis,
  type ProvisionClassification,
  type ProvisionFigures,
  VIRTUALLY_CERTAIN,
} from "./provisions-calc.ts";

// FAMA-48 (D1141 ⑤): the one place FA-24's conditional claims are decided (S60 rules 23 and 27).
// It sits in contracts so the page can import it: the page's notes, the demo answer and its
// principles paragraph, and the Copilot scope's extra instruction all read `provisionsClaims`;
// none of them decides a claim from the figures again. A claim not listed here is never made.

/** The carrying amount C and the first year's interest, as the figures show them. */
interface DiscountedAmounts {
  readonly carrying: string;
  readonly firstYearInterest: string;
}

/** What may be said about one result; every field is decided from its numbers alone. */
export interface ProvisionClaims {
  readonly classification: ProvisionClassification;
  /** The likelihood as a percentage without trailing zeros, e.g. "90" or "50.01". */
  readonly likelihood: string;
  readonly basis: ProvisionBasis;
  /**
   * Range mode with low and high exactly equal (D1157): the amount is certain, so the midpoint
   * sentence, which says each point in the range is as likely as any other, is not said.
   */
  readonly degenerateRange: boolean;
  readonly bestEstimate: string;
  /** Recognised and C < E: measured at present value, with the first year's interest. */
  readonly discounted: DiscountedAmounts | null;
  /**
   * AUDIT-12 FA24-4 (D1161): recognised, n > 0 and C = E at cent precision (compared exactly):
   * measured at present value, but discounting does not change the amount. The answer and the
   * page's discounting note say so; `discounted` and `undiscounted` are then both off.
   */
  readonly discountNoEffect: DiscountedAmounts | null;
  /** Recognised with n = 0: not discounted, so there is no interest to recognise. */
  readonly undiscounted: boolean;
  /** Recognised and A > 0: a separate asset, not deducted from the provision. */
  readonly reimbursementAsset: string | null;
  /** Recognised, virtually certain (q > 95) and R > C: the asset is capped at C. */
  readonly reimbursementCapped: boolean;
}

/** A percentage's text without trailing zeros: "90.00" reads "90" and "50.10" reads "50.1". */
export const percentText = (value: string) => fixed(hundredths(value), 2).replace(/\.?0+$/u, "");

/** FA-24's claim gate for a valid input and its calculated figures (with or without `status`). */
export function provisionsClaims(
  input: ProvisionInput,
  figures: Omit<ProvisionFigures, "status">,
): ProvisionClaims {
  const recognised = figures.classification === "recognise";
  const carrying = hundredths(figures.carrying);
  const asset = hundredths(figures.reimbursementAsset);
  const certain = hundredths(input.reimbursementCertainty) > VIRTUALLY_CERTAIN;
  const estimate = hundredths(figures.bestEstimate);
  const discounted = recognised && carrying < estimate;
  const noEffect = recognised && BigInt(input.years) > 0n && carrying === estimate;
  const amounts = { carrying: figures.carrying, firstYearInterest: figures.firstYearInterest };
  return {
    classification: figures.classification,
    likelihood: percentText(input.likelihood),
    basis: figures.basis,
    degenerateRange: input.mode === "range" && hundredths(input.low) === hundredths(input.high),
    bestEstimate: figures.bestEstimate,
    discounted: discounted ? amounts : null,
    discountNoEffect: noEffect ? amounts : null,
    undiscounted: recognised && Number(input.years) === 0,
    reimbursementAsset: recognised && asset > 0n ? figures.reimbursementAsset : null,
    reimbursementCapped: recognised && certain && hundredths(input.reimbursement) > carrying,
  };
}
