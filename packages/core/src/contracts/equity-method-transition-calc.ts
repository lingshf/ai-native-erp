import {
  type EquityMethodTransitionClaims,
  equityMethodTransitionClaims,
} from "./equity-method-transition-claims.ts";
import type { EquityMethodTransitionUnits } from "./equity-method-transition-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-86 (D1331 ③④): FA-42's exact layer. Amounts are whole cents and percentages whole
// hundredths of a percent, all BigInt. Six figures round, each once and half away from zero:
// DC (cost × sold ÷ held) and the five `share`s RS, SP, SC, SO and SR; the rest add and subtract
// cents. Three
// whole-set rules come first, only for input without field issues, the first broken one reported.

export type EquityMethodTransitionRuleCode =
  | "remaining_still_control"
  | "remaining_below_influence"
  | "excess_loss";
/** A whole-set rule is broken: its issue, without a field. */
export interface EquityMethodTransitionInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: EquityMethodTransitionRuleCode;
  }[];
}

/** Every shown figure as a decimal string and the claims: `result`'s sixteen keys. */
export interface EquityMethodTransitionFigures {
  readonly status: "calculated";
  /** The retained percentage, e.g. "40.00". */
  readonly remainingPercent: string;
  readonly disposedCarryingAmount: string;
  /** Gain on disposal; a loss is negative. */
  readonly disposalGain: string;
  readonly remainingCost: string;
  readonly retainedFairShare: string;
  /** Remaining cost less the retained share; goodwill is positive. */
  readonly costLessShare: string;
  readonly costAdjustment: string;
  readonly priorShare: string;
  readonly currentShare: string;
  readonly ociShare: string;
  readonly adjustedCarryingAmount: string;
  readonly retainedEarningsAdjustment: string;
  readonly surplusReserve: string;
  readonly undistributedProfit: string;
  readonly investmentIncome: string;
  readonly claims: EquityMethodTransitionClaims;
}

/** One hundred percent in hundredths of a percent. */
const PERCENT_SCALE = 10_000n;
const SPLIT_PERCENT = { control: 5_000n, influence: 2_000n } as const;

/** An amount's share at a percentage, to the cent. */
const share = (amount: bigint, percent: bigint) => roundedUnits(amount * percent, PERCENT_SCALE);

/** The figures every rule and the result need, in the task book's order. */
function figures(units: EquityMethodTransitionUnits) {
  const remainingPercent = units.originalPercent - units.disposedPercent;
  const disposedCarryingAmount = roundedUnits(
    units.originalCost * units.disposedPercent,
    units.originalPercent,
  );
  const remainingCost = units.originalCost - disposedCarryingAmount;
  const retainedFairShare = share(units.acquisitionFairNetAssets, remainingPercent);
  const costLessShare = remainingCost - retainedFairShare;
  const costAdjustment = costLessShare < 0n ? -costLessShare : 0n;
  const priorShare = share(units.priorProfit - units.priorDividends, remainingPercent);
  const currentShare = share(units.currentProfit, remainingPercent);
  const ociShare = share(units.ociChange, remainingPercent);
  return {
    remainingPercent,
    disposedCarryingAmount,
    disposalGain: units.disposalProceeds - disposedCarryingAmount,
    remainingCost,
    retainedFairShare,
    costLessShare,
    costAdjustment,
    priorShare,
    currentShare,
    ociShare,
    adjustedCarryingAmount: remainingCost + costAdjustment + priorShare + currentShare + ociShare,
  };
}

/** The first whole-set rule the input breaks: still control, below influence, then excess loss. */
export function equityMethodTransitionRuleCodes(
  units: EquityMethodTransitionUnits,
): EquityMethodTransitionRuleCode[] {
  const remaining = units.originalPercent - units.disposedPercent;
  if (remaining > SPLIT_PERCENT.control) return ["remaining_still_control"];
  if (remaining < SPLIT_PERCENT.influence) return ["remaining_below_influence"];
  return figures(units).adjustedCarryingAmount < 0n ? ["excess_loss"] : [];
}

/** FA-42's figures and claims from a valid input that keeps every whole-set rule. */
export function equityMethodTransitionFigures(
  units: EquityMethodTransitionUnits,
): EquityMethodTransitionFigures {
  const f = figures(units);
  const retainedEarningsAdjustment = f.costAdjustment + f.priorShare;
  const surplusReserve = share(retainedEarningsAdjustment, units.reserveRate);
  const cents = (value: bigint) => fixed(value, 2);
  return {
    status: "calculated",
    remainingPercent: cents(f.remainingPercent),
    disposedCarryingAmount: cents(f.disposedCarryingAmount),
    disposalGain: cents(f.disposalGain),
    remainingCost: cents(f.remainingCost),
    retainedFairShare: cents(f.retainedFairShare),
    costLessShare: cents(f.costLessShare),
    costAdjustment: cents(f.costAdjustment),
    priorShare: cents(f.priorShare),
    currentShare: cents(f.currentShare),
    ociShare: cents(f.ociShare),
    adjustedCarryingAmount: cents(f.adjustedCarryingAmount),
    retainedEarningsAdjustment: cents(retainedEarningsAdjustment),
    surplusReserve: cents(surplusReserve),
    undistributedProfit: cents(retainedEarningsAdjustment - surplusReserve),
    investmentIncome: cents(f.disposalGain + f.currentShare),
    claims: equityMethodTransitionClaims(f.costLessShare, f.disposalGain),
  };
}
