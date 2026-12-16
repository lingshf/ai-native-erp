import { fixed, roundedUnits } from "./exact-decimal.ts";
import { type ErrorCorrectionClaims, errorCorrectionClaims } from "./error-correction-claims.ts";
import type { ErrorCorrectionUnits } from "./error-correction-fields.ts";

// FAMA-67 (D1263): FA-35's calculation (CAS 28). Amounts are whole cents and rates basis points,
// all BigInt. The tax and the surplus reserve are each rounded once, half a cent away from zero
// (roundedUnits); the net profit and the retained earnings are the remainders, so T + N = D and,
// for a material error, R + U = N always hold. An immaterial error is corrected in the current
// period, so the opening retained earnings (R and U) are not adjusted.

const BASIS_POINTS = 10_000n;

/** Every shown figure as a signed decimal string, and the claims. */
export interface ErrorCorrectionFigures {
  readonly status: "calculated";
  /** D: the expense adjustment before tax, C − B; positive means the prior profit was overstated. */
  readonly expenseAdjustment: string;
  /** T: the reduction of income tax expense, signed with D. */
  readonly taxExpenseReduction: string;
  /** N: the reduction of net profit, D − T. */
  readonly netProfitReduction: string;
  /** R: the reduction of the opening statutory surplus reserve; 0 for an immaterial error. */
  readonly surplusReserveReduction: string;
  /** U: the reduction of opening retained earnings, N − R; 0 for an immaterial error. */
  readonly retainedEarningsReduction: string;
  readonly claims: ErrorCorrectionClaims;
}

/** The chain of adjustments in cents: D, then T and N, then R and U. */
export interface ErrorCorrectionChain {
  readonly expense: bigint;
  readonly tax: bigint;
  readonly netProfit: bigint;
  readonly reserve: bigint;
  readonly retainedEarnings: bigint;
}

/** The adjustment chain of one valid input. */
export function errorCorrectionChain(units: ErrorCorrectionUnits): ErrorCorrectionChain {
  const expense = units.correctExpense - units.recordedExpense;
  const tax = roundedUnits(expense * units.taxRate, BASIS_POINTS);
  const netProfit = expense - tax;
  if (!units.material) return { expense, tax, netProfit, reserve: 0n, retainedEarnings: 0n };
  const reserve = roundedUnits(netProfit * units.reserveRate, BASIS_POINTS);
  return { expense, tax, netProfit, reserve, retainedEarnings: netProfit - reserve };
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** FA-35's figures and claims from a valid input. */
export function errorCorrectionFigures(units: ErrorCorrectionUnits): ErrorCorrectionFigures {
  const chain = errorCorrectionChain(units);
  return {
    status: "calculated",
    expenseAdjustment: yuan(chain.expense),
    taxExpenseReduction: yuan(chain.tax),
    netProfitReduction: yuan(chain.netProfit),
    surplusReserveReduction: yuan(chain.reserve),
    retainedEarningsReduction: yuan(chain.retainedEarnings),
    claims: errorCorrectionClaims({ material: units.material, expenseAdjustment: chain.expense }),
  };
}
