import { type DividendPolicyClaims, dividendPolicyClaims } from "./dividend-policy-claims.ts";
import type { DividendPolicyUnits } from "./dividend-policy-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-68 (D1265 ③): MA-28's calculation. Amounts are whole cents and ratios basis points, all
// BigInt. Only the equity need E and the fixed payout dividend Dp are rounded, each once, half a
// cent away from zero (roundedUnits); both are products of non-negative values. The rest are
// whole-cent sums, so Dr + Rr = NI, Dp + Rp = NI, Rr = min(NI, E) and Rr + Xr = E always hold.

const BASIS_POINTS = 10_000n;

/** Every shown figure as a decimal string, and the claims; only the difference may be negative. */
export interface DividendPolicyFigures {
  readonly status: "calculated";
  /** E: the equity the investment needs under the target capital structure, I × e. */
  readonly equityNeed: string;
  /** Dr: the residual policy's dividend, max(0, NI − E). */
  readonly residualDividend: string;
  /** Rr: the residual policy's retained earnings, NI − Dr. */
  readonly residualRetained: string;
  /** Xr: the new equity the residual policy must raise, max(0, E − NI). */
  readonly externalEquity: string;
  /** Dp: the fixed payout policy's dividend, NI × p. */
  readonly fixedDividend: string;
  /** Rp: the fixed payout policy's retained earnings, NI − Dp. */
  readonly fixedRetained: string;
  /** Δ = Dr − Dp; positive means the residual policy pays more. */
  readonly difference: string;
  readonly claims: DividendPolicyClaims;
}

/** Both policies' figures in cents. */
export interface DividendPolicyCents {
  readonly equityNeed: bigint;
  readonly residualDividend: bigint;
  readonly residualRetained: bigint;
  readonly externalEquity: bigint;
  readonly fixedDividend: bigint;
  readonly fixedRetained: bigint;
  readonly difference: bigint;
}

const atLeastZero = (cents: bigint) => (cents > 0n ? cents : 0n);

/** Both policies' figures of one valid input. */
export function dividendPolicyCents(units: DividendPolicyUnits): DividendPolicyCents {
  const netIncome = units.netIncome;
  const equityNeed = roundedUnits(
    units.investmentRequirement * units.targetEquityRatio,
    BASIS_POINTS,
  );
  const residualDividend = atLeastZero(netIncome - equityNeed);
  const fixedDividend = roundedUnits(netIncome * units.payoutRatio, BASIS_POINTS);
  return {
    equityNeed,
    residualDividend,
    residualRetained: netIncome - residualDividend,
    externalEquity: atLeastZero(equityNeed - netIncome),
    fixedDividend,
    fixedRetained: netIncome - fixedDividend,
    difference: residualDividend - fixedDividend,
  };
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** MA-28's figures and claims from a valid input. */
export function dividendPolicyFigures(units: DividendPolicyUnits): DividendPolicyFigures {
  const cents = dividendPolicyCents(units);
  return {
    status: "calculated",
    equityNeed: yuan(cents.equityNeed),
    residualDividend: yuan(cents.residualDividend),
    residualRetained: yuan(cents.residualRetained),
    externalEquity: yuan(cents.externalEquity),
    fixedDividend: yuan(cents.fixedDividend),
    fixedRetained: yuan(cents.fixedRetained),
    difference: yuan(cents.difference),
    claims: dividendPolicyClaims({
      netIncome: units.netIncome,
      equityNeed: cents.equityNeed,
      difference: cents.difference,
    }),
  };
}
