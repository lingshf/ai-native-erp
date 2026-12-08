import { roundedUnits } from "./exact-decimal.ts";
import type { EquityMethodInputs } from "./equity-method.ts";

// FAMA-30 (D1042): FA-12's exact layer (equity method). Amounts are whole cents and the ownership
// whole hundredths of a percent, so each share — an amount times the ownership — is a whole number
// of millionths of a currency unit and is exact. Each share then rounds to the cent on its own
// (half away from zero); every later figure adds those cents and never re-applies the ownership.

const MILLIONTHS_PER_CENT = 10_000n;
const cents = (millionths: bigint) => roundedUnits(millionths, MILLIONTHS_PER_CENT);

/**
 * A well-formed amount or percentage of at most two places as whole hundredths, keeping its sign.
 * Kept local like MA-15's (D1044): importing FA-11's copy splits a shared chunk out of DeferredTax.
 */
export function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}

export type GoodwillEffect = "bargain" | "implicit" | "none";

/** Each share before rounding, in millionths of a currency unit. */
export interface ExactEquityShares {
  readonly shareOfFairValue: bigint;
  readonly ociShare: bigint;
  readonly dividendShare: bigint;
  readonly incomeShare: bigint;
}
export interface EquityInitialMeasurement {
  readonly shareOfFairValue: bigint;
  readonly goodwillEffect: GoodwillEffect;
  /** Share less cost when the cost is lower; recognised as non-operating income. */
  readonly bargainGain: bigint;
  /** Cost less share when the cost is higher; stays inside the cost. */
  readonly implicitGoodwill: bigint;
  readonly initialCarrying: bigint;
}
/** Every figure in cents, except `exact`. */
export interface ExactEquityMethod extends EquityInitialMeasurement {
  readonly exact: ExactEquityShares;
  readonly ociShare: bigint;
  readonly dividendShare: bigint;
  /** Below zero breaks the whole-set rule; the public layer refuses it. */
  readonly carryingBeforeIncome: bigint;
  readonly incomeShare: bigint;
  readonly recognizedIncome: bigint;
  readonly unrecognizedLoss: bigint;
  readonly endingCarrying: bigint;
  readonly components: {
    readonly cost: bigint;
    readonly incomeAdjustment: bigint;
    readonly oci: bigint;
  };
  readonly profitImpact: bigint;
  readonly costMethod: { readonly carrying: bigint; readonly investmentIncome: bigint };
}

/** An amount times the ownership, exactly, in millionths. */
const shareOf = (amount: string, ownershipPercent: string) =>
  hundredths(amount) * hundredths(ownershipPercent);

/** The four amounts times the ownership, exactly. */
export function equityShares(inputs: EquityMethodInputs): ExactEquityShares {
  const share = (amount: string) => shareOf(amount, inputs.ownershipPercent);
  return {
    shareOfFairValue: share(inputs.investeeFairNetAssets),
    ociShare: share(inputs.investeeOci),
    dividendShare: share(inputs.investeeDividends),
    incomeShare: share(inputs.investeeNetIncome),
  };
}

/** The cost against the share of the fair value: a bargain raises the carrying to the share. */
function initialMeasurement(cost: bigint, shareOfFairValue: bigint): EquityInitialMeasurement {
  const effect: GoodwillEffect =
    cost < shareOfFairValue ? "bargain" : cost > shareOfFairValue ? "implicit" : "none";
  return {
    shareOfFairValue,
    goodwillEffect: effect,
    bargainGain: effect === "bargain" ? shareOfFairValue - cost : 0n,
    implicitGoodwill: effect === "implicit" ? cost - shareOfFairValue : 0n,
    initialCarrying: effect === "bargain" ? shareOfFairValue : cost,
  };
}

/** The initial measurement from the three acquisition fields alone, in cents. */
export function acquisitionMeasurement(
  inputs: Pick<EquityMethodInputs, "cost" | "investeeFairNetAssets" | "ownershipPercent">,
): EquityInitialMeasurement {
  const share = cents(shareOf(inputs.investeeFairNetAssets, inputs.ownershipPercent));
  return initialMeasurement(hundredths(inputs.cost), share);
}

/** A loss is recognised only down to a zero carrying amount; the rest is memorandum only. */
function recognition(carryingBeforeIncome: bigint, incomeShare: bigint) {
  const floor = -carryingBeforeIncome;
  const recognizedIncome = incomeShare < floor ? floor : incomeShare;
  return { recognizedIncome, unrecognizedLoss: recognizedIncome - incomeShare };
}

/** The exact figures of well-formed inputs, in the order OCI → dividends → net income. */
export function equityMethodExact(inputs: EquityMethodInputs): ExactEquityMethod {
  const exact = equityShares(inputs);
  const cost = hundredths(inputs.cost);
  const initial = acquisitionMeasurement(inputs);
  const ociShare = cents(exact.ociShare);
  const dividendShare = cents(exact.dividendShare);
  const incomeShare = cents(exact.incomeShare);
  const carryingBeforeIncome = initial.initialCarrying + ociShare - dividendShare;
  const { recognizedIncome, unrecognizedLoss } = recognition(carryingBeforeIncome, incomeShare);
  return {
    exact,
    ...initial,
    ociShare,
    dividendShare,
    carryingBeforeIncome,
    incomeShare,
    recognizedIncome,
    unrecognizedLoss,
    endingCarrying: carryingBeforeIncome + recognizedIncome,
    components: {
      cost: initial.initialCarrying,
      incomeAdjustment: recognizedIncome - dividendShare,
      oci: ociShare,
    },
    profitImpact: initial.bargainGain + recognizedIncome,
    costMethod: { carrying: cost, investmentIncome: dividendShare },
  };
}
