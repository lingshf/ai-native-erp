import { roundedUnits } from "./exact-decimal.ts";
import type { ConsolidationEliminationInputs } from "./consolidation-elimination.ts";

// FAMA-31 (D1046): FA-13's exact layer (consolidation worksheet). Amounts are whole cents and the
// percentages whole hundredths of a percent, so an amount times a percentage is a whole number of
// millionths of a currency unit and is exact. The parent's shares round on the accumulated balance
// (A0 at acquisition, A1 after the year's net income), the dividend it received on its own; every
// non-controlling figure is the total less the parent's cents and is never rounded again.

const MILLIONTHS_PER_CENT = 10_000n;
const cents = (millionths: bigint) => roundedUnits(millionths, MILLIONTHS_PER_CENT);

/**
 * A well-formed amount or percentage of at most two places as whole hundredths, keeping its sign.
 * Kept local like FA-12's (D1044): importing another page's copy splits a shared chunk.
 */
export function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}

type Acquisition = Pick<
  ConsolidationEliminationInputs,
  "cost" | "ownershipPercent" | "subsidiaryOpeningEquity"
>;

/** The parent's figures before rounding, in millionths of a currency unit. */
export interface ExactConsolidationShares {
  /** A0: the opening equity times the ownership. */
  readonly shareAtAcquisition: bigint;
  /** A1: the opening equity plus the net income, times the ownership. */
  readonly shareAfterIncome: bigint;
  /** The cash dividend times the ownership: what the parent books as cost-method income. */
  readonly dividendShare: bigint;
  /** The intra-group margin times the part still held. */
  readonly unrealizedProfit: bigint;
}
export interface ConsolidationAcquisitionCents {
  /** S = A0. */
  readonly shareOfNetAssets: bigint;
  /** Cost less S; below zero is a bargain purchase, which the whole-set rule refuses. */
  readonly goodwill: bigint;
  readonly nciAtAcquisition: bigint;
}
/** Every figure in cents, except `exact`. */
export interface ExactConsolidationElimination extends ConsolidationAcquisitionCents {
  readonly exact: ExactConsolidationShares;
  readonly incomeShare: bigint;
  readonly dividendShare: bigint;
  readonly adjustedInvestment: bigint;
  readonly costMethodIncome: bigint;
  readonly subsidiaryEndingEquity: bigint;
  readonly nciEnding: bigint;
  readonly nciIncome: bigint;
  readonly intraMargin: bigint;
  readonly unrealizedProfit: bigint;
  readonly consolidatedNetIncome: bigint;
  readonly attributableToParent: bigint;
}

/** An amount times a percentage, exactly, in millionths. */
const shareOf = (amount: string, percent: string) => hundredths(amount) * hundredths(percent);

/** The parent's four exact shares. */
export function consolidationShares(
  inputs: ConsolidationEliminationInputs,
): ExactConsolidationShares {
  const p = inputs.ownershipPercent;
  const afterIncome =
    hundredths(inputs.subsidiaryOpeningEquity) + hundredths(inputs.subsidiaryNetIncome);
  const margin = hundredths(inputs.intraSales) - hundredths(inputs.intraCost);
  return {
    shareAtAcquisition: shareOf(inputs.subsidiaryOpeningEquity, p),
    shareAfterIncome: afterIncome * hundredths(p),
    dividendShare: shareOf(inputs.subsidiaryDividends, p),
    unrealizedProfit: margin * hundredths(inputs.unsoldPercent),
  };
}

/** The initial measurement from the three acquisition fields alone, in cents. */
export function consolidationAcquisition(inputs: Acquisition): ConsolidationAcquisitionCents {
  const share = cents(shareOf(inputs.subsidiaryOpeningEquity, inputs.ownershipPercent));
  return {
    shareOfNetAssets: share,
    goodwill: hundredths(inputs.cost) - share,
    nciAtAcquisition: hundredths(inputs.subsidiaryOpeningEquity) - share,
  };
}

/** Cost method to equity method: the income share by accumulated balances, the dividend received. */
function equityAdjustment(cost: bigint, exact: ExactConsolidationShares) {
  const incomeShare = cents(exact.shareAfterIncome) - cents(exact.shareAtAcquisition);
  const dividendShare = cents(exact.dividendShare);
  return {
    incomeShare,
    dividendShare,
    adjustedInvestment: cost + incomeShare - dividendShare,
    costMethodIncome: dividendShare,
  };
}

/** The subsidiary's ending equity and the non-controlling interest: totals less the parent's part. */
function subsidiaryAndNci(
  inputs: ConsolidationEliminationInputs,
  incomeShare: bigint,
  parentAfterDividend: bigint,
) {
  const netIncome = hundredths(inputs.subsidiaryNetIncome);
  const subsidiaryEndingEquity =
    hundredths(inputs.subsidiaryOpeningEquity) + netIncome - hundredths(inputs.subsidiaryDividends);
  return {
    subsidiaryEndingEquity,
    nciEnding: subsidiaryEndingEquity - parentAfterDividend,
    nciIncome: netIncome - incomeShare,
  };
}

/** Group net income less the downstream unrealized profit, all of it borne by the parent. */
function groupIncome(
  inputs: ConsolidationEliminationInputs,
  incomeShare: bigint,
  unrealized: bigint,
) {
  const parentOwn = hundredths(inputs.parentOwnIncome);
  return {
    consolidatedNetIncome: parentOwn + hundredths(inputs.subsidiaryNetIncome) - unrealized,
    attributableToParent: parentOwn + incomeShare - unrealized,
  };
}

/** The exact figures of well-formed inputs; the whole-set rules are checked by the caller. */
export function consolidationEliminationExact(
  inputs: ConsolidationEliminationInputs,
): ExactConsolidationElimination {
  const exact = consolidationShares(inputs);
  const acquisition = consolidationAcquisition(inputs);
  const adjusted = equityAdjustment(hundredths(inputs.cost), exact);
  const parentAfterDividend = cents(exact.shareAfterIncome) - adjusted.dividendShare;
  const unrealizedProfit = cents(exact.unrealizedProfit);
  return {
    exact,
    ...acquisition,
    ...adjusted,
    ...subsidiaryAndNci(inputs, adjusted.incomeShare, parentAfterDividend),
    intraMargin: hundredths(inputs.intraSales) - hundredths(inputs.intraCost),
    unrealizedProfit,
    ...groupIncome(inputs, adjusted.incomeShare, unrealizedProfit),
  };
}
