import {
  type BusinessCombinationClaims,
  businessCombinationClaims,
} from "./business-combination-claims.ts";
import type {
  BusinessCombinationControlType,
  BusinessCombinationUnits,
} from "./business-combination-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-79 (D1315 ④): FA-39's exact layer, a controlling interest bought for cash on the
// combination date. Amounts are whole cents and the share basis points (R = 10,000), all BigInt.
// Only the two shares are rounded, once each, half a cent away from zero (roundedUnits): the
// share of the fair value (SF) when not under common control, the share of the book net assets
// (SB) under it. Every other figure is a difference of whole cents, so each identity holds to the
// cent: GW − BG = C − SF and SF + NCI = V; SB + KR + RE = C when the price exceeds SB, otherwise
// SB = C + KA. The entry is shown only; its debits equal its credits and nothing is posted.

const R = 10_000n;
const amount = (cents: bigint) => fixed(cents, 2);
const atLeastZero = (cents: bigint) => (cents > 0n ? cents : 0n);
const smaller = (left: bigint, right: bigint) => (left < right ? left : right);

/** The accounts of the combination-date entry. */
export type BusinessCombinationAccount =
  | "investment"
  | "cash"
  | "sharePremium"
  | "retainedEarnings";
/** One line of the combination-date entry, as a decimal string. */
export interface BusinessCombinationEntry {
  readonly side: "debit" | "credit";
  readonly account: BusinessCombinationAccount;
  readonly amount: string;
}

/** Every figure as a decimal string; the other type's figures are null. */
export interface BusinessCombinationFigures {
  readonly status: "calculated";
  readonly controlType: BusinessCombinationControlType;
  /** SF, GW, BG and NCI: not under common control. */
  readonly fairShare: string | null;
  readonly goodwill: string | null;
  readonly bargainGain: string | null;
  readonly nonControllingInterest: string | null;
  /** SB, D, KR, RE and KA: under common control. */
  readonly bookShare: string | null;
  readonly difference: string | null;
  readonly premiumReduced: string | null;
  readonly retainedReduced: string | null;
  readonly premiumAdded: string | null;
  /** The combination-date entry, display only; zero premium or retained lines are left out. */
  readonly entries: readonly BusinessCombinationEntry[];
  readonly claims: BusinessCombinationClaims;
}

type Line = readonly [BusinessCombinationEntry["side"], BusinessCombinationAccount, bigint];
/** The investment and cash lines always show; a share premium or retained earnings line when not zero. */
const shown = ([, account, cents]: Line) =>
  account === "investment" || account === "cash" || cents !== 0n;
const entries = (lines: readonly Line[]) =>
  lines.filter(shown).map(
    ([side, account, cents]): BusinessCombinationEntry => ({
      side,
      account,
      amount: amount(cents),
    }),
  );

const nothingShared = {
  fairShare: null,
  goodwill: null,
  bargainGain: null,
  nonControllingInterest: null,
  bookShare: null,
  difference: null,
  premiumReduced: null,
  retainedReduced: null,
  premiumAdded: null,
} as const;

/** Not under common control: the investment at cost; goodwill or a gain against the fair share. */
function nonCommonFigures(units: BusinessCombinationUnits): BusinessCombinationFigures {
  const { consideration: price, fairNetAssets } = units;
  const share = roundedUnits(fairNetAssets * units.sharePercent, R);
  return {
    status: "calculated",
    controlType: "nonCommon",
    ...nothingShared,
    fairShare: amount(share),
    goodwill: amount(atLeastZero(price - share)),
    bargainGain: amount(atLeastZero(share - price)),
    nonControllingInterest: amount(fairNetAssets - share),
    entries: entries([
      ["debit", "investment", price],
      ["credit", "cash", price],
    ]),
    claims: businessCombinationClaims("nonCommon", price, share),
  };
}

/** Under common control: the investment at the book share; the difference to share premium first. */
function commonFigures(units: BusinessCombinationUnits): BusinessCombinationFigures {
  const { consideration: price, sharePremium } = units;
  const share = roundedUnits(units.bookNetAssets * units.sharePercent, R);
  const exceeds = price > share;
  const difference = exceeds ? price - share : share - price;
  const premiumReduced = exceeds ? smaller(difference, sharePremium) : 0n;
  const retainedReduced = exceeds ? difference - premiumReduced : 0n;
  const premiumAdded = exceeds ? 0n : difference;
  return {
    status: "calculated",
    controlType: "common",
    ...nothingShared,
    bookShare: amount(share),
    difference: amount(difference),
    premiumReduced: amount(premiumReduced),
    retainedReduced: amount(retainedReduced),
    premiumAdded: amount(premiumAdded),
    entries: entries([
      ["debit", "investment", share],
      ["debit", "sharePremium", premiumReduced],
      ["debit", "retainedEarnings", retainedReduced],
      ["credit", "cash", price],
      ["credit", "sharePremium", premiumAdded],
    ]),
    claims: businessCombinationClaims("common", price, share),
  };
}

/** FA-39's figures and claims from a valid input; every valid input calculates. */
export function businessCombinationFigures(
  units: BusinessCombinationUnits,
): BusinessCombinationFigures {
  return units.controlType === "common" ? commonFigures(units) : nonCommonFigures(units);
}
