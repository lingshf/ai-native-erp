import { fixed } from "./exact-decimal.ts";
import {
  type NonmonetaryExchangeBasis,
  type NonmonetaryExchangeClaims,
  nonmonetaryExchangeClaims,
} from "./nonmonetary-exchange-claims.ts";
import type { NonmonetaryExchangeUnits } from "./nonmonetary-exchange-fields.ts";

// FAMA-62 (D1240 ③④⑤): FA-31's exact calculation (CAS 7, 2019). Amounts are whole cents, all
// BigInt like FA-30 although every figure stays below 2^53: only additions and subtractions, no
// rounding. The one division is the shown boot ratio, cut down to whole basis points. Both
// columns of the result come from the same `measuredAt`.

export type NonmonetaryExchangeRuleCode = "boot_ratio_at_least_25" | "carrying_cost_not_positive";
/** A whole-set rule is broken: the issues in their fixed order, each without a field. */
export interface NonmonetaryExchangeInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: NonmonetaryExchangeRuleCode;
  }[];
}

/** One basis's figures in yuan; a negative gain is a loss. */
export interface NonmonetaryExchangeMeasure {
  readonly cost: string;
  readonly gain: string;
}

export type NonmonetaryExchangeAccount =
  | "assetReceived"
  | "bankBootReceived"
  | "assetGivenUp"
  | "bankBootPaid"
  | "bankFees"
  | "disposalGainLoss";
/** One line of the entry preview; the amount is never zero and has no sign. */
export interface NonmonetaryExchangeEntryLine {
  readonly account: NonmonetaryExchangeAccount;
  readonly side: "debit" | "credit";
  readonly amount: string;
}

/** Every shown figure as a decimal string, the chosen basis's entry preview and the claims. */
export interface NonmonetaryExchangeFigures extends NonmonetaryExchangeMeasure {
  readonly status: "calculated";
  readonly basis: NonmonetaryExchangeBasis;
  /** The boot ratio cut down to basis points, such as "6.25%"; never above "24.99%". */
  readonly bootRatio: string;
  /** The other basis's figures, or null when its cost would not be positive. */
  readonly alternative: NonmonetaryExchangeMeasure | null;
  readonly entries: readonly NonmonetaryExchangeEntryLine[];
  /** The entry's debit total, equal to its credit total. */
  readonly total: string;
  readonly claims: NonmonetaryExchangeClaims;
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** The whole-set rules in order; the ratio is compared exactly: 3P < F and 4R < F. */
export function nonmonetaryExchangeRuleCodes(
  units: NonmonetaryExchangeUnits,
): NonmonetaryExchangeRuleCode[] {
  const codes: NonmonetaryExchangeRuleCode[] = [];
  if (3n * units.bootPaid >= units.fairValue || 4n * units.bootReceived >= units.fairValue)
    codes.push("boot_ratio_at_least_25");
  if (units.fairValueBasis === "no" && measuredAt("carryingAmount", units).cost <= 0n)
    codes.push("carrying_cost_not_positive");
  return codes;
}

/** One basis's exact cost and gain: (F or C) + P − R + T, and F − C or nothing. */
export function measuredAt(basis: NonmonetaryExchangeBasis, units: NonmonetaryExchangeUnits) {
  const base = basis === "fairValue" ? units.fairValue : units.carryingAmount;
  const cost = base + units.bootPaid - units.bootReceived + units.fees;
  const gain = basis === "fairValue" ? units.fairValue - units.carryingAmount : 0n;
  return { cost, gain };
}

/** The boot ratio in whole basis points, cut down: P/(P + F) when paid, R/F when received. */
function bootRatioBasisPoints(units: NonmonetaryExchangeUnits): bigint {
  if (units.bootPaid > 0n) return (10_000n * units.bootPaid) / (units.bootPaid + units.fairValue);
  return (10_000n * units.bootReceived) / units.fairValue;
}

type Line = readonly [NonmonetaryExchangeAccount, bigint];

/** Lines whose amount is zero are left out; a negative amount goes to the other side. */
function entry(debits: readonly Line[], credits: readonly Line[]): NonmonetaryExchangeEntryLine[] {
  const line =
    (side: "debit" | "credit") =>
    ([account, cents]: Line): NonmonetaryExchangeEntryLine[] => {
      if (cents === 0n) return [];
      const flipped = side === "debit" ? "credit" : "debit";
      return [
        { account, side: cents > 0n ? side : flipped, amount: yuan(cents < 0n ? -cents : cents) },
      ];
    };
  return [...debits.flatMap(line("debit")), ...credits.flatMap(line("credit"))];
}

const measure = ({ cost, gain }: { cost: bigint; gain: bigint }): NonmonetaryExchangeMeasure => ({
  cost: yuan(cost),
  gain: yuan(gain),
});

/** FA-31's figures, entry and claims from a valid input that meets the whole-set rules. */
export function nonmonetaryExchangeFigures(
  units: NonmonetaryExchangeUnits,
): NonmonetaryExchangeFigures {
  const basis = units.fairValueBasis === "yes" ? "fairValue" : "carryingAmount";
  const chosen = measuredAt(basis, units);
  const other = measuredAt(basis === "fairValue" ? "carryingAmount" : "fairValue", units);
  const entries = entry(
    [
      ["assetReceived", chosen.cost],
      ["bankBootReceived", units.bootReceived],
    ],
    [
      ["assetGivenUp", units.carryingAmount],
      ["bankBootPaid", units.bootPaid],
      ["bankFees", units.fees],
      ["disposalGainLoss", chosen.gain],
    ],
  );
  const total = chosen.cost + units.bootReceived + (chosen.gain < 0n ? -chosen.gain : 0n);
  return {
    status: "calculated",
    basis,
    bootRatio: `${fixed(bootRatioBasisPoints(units), 2)}%`,
    ...measure(chosen),
    alternative: other.cost > 0n ? measure(other) : null,
    entries,
    total: yuan(total),
    claims: nonmonetaryExchangeClaims({ basis, gain: chosen.gain }),
  };
}
