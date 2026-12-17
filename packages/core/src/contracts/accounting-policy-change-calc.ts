import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type AccountingPolicyChangeClaims,
  accountingPolicyChangeClaims,
} from "./accounting-policy-change-claims.ts";
import type { AccountingPolicyChangeUnits } from "./accounting-policy-change-fields.ts";

// FAMA-69 (D1271 ③): FA-36's calculation (CAS 28). Amounts are whole cents and rates basis
// points, all BigInt. Each tax effect and the surplus reserve are rounded once, half a cent away
// from zero (roundedUnits); the net figures are the remainders, so T + N = A for every period
// and, applied retrospectively, R + U = C. The cumulative effect is the after-tax total of the
// earlier years and the prior year only: this year's difference goes to this year's profit.
// Applied prospectively, nothing before this year is computed and R = U = 0.

const BASIS_POINTS = 10_000n;

/** Every shown figure as a signed decimal string (null: not computed), and the claims. */
export interface AccountingPolicyChangeFigures {
  readonly status: "calculated";
  /** T0: the tax effect of the earlier years' difference. */
  readonly earlierTaxEffect: string | null;
  /** N0: the prior year's opening retained earnings adjustment, A0 − T0. */
  readonly priorOpeningAdjustment: string | null;
  /** T1: the prior year's income tax expense adjustment. */
  readonly priorTaxEffect: string | null;
  /** N1: the prior year's net profit adjustment, A1 − T1. */
  readonly priorNetProfitAdjustment: string | null;
  /** C: the cumulative effect, N0 + N1, adjusting this year's opening retained earnings. */
  readonly cumulativeEffect: string | null;
  /** R: the opening surplus reserve adjustment; 0 when applied prospectively. */
  readonly surplusReserveAdjustment: string;
  /** U: the opening undistributed profit adjustment, C − R; 0 when applied prospectively. */
  readonly retainedEarningsAdjustment: string;
  /** T2: this year's income tax expense effect. */
  readonly currentTaxEffect: string;
  /** N2: this year's net profit effect, A2 − T2. */
  readonly currentNetProfitEffect: string;
  readonly claims: AccountingPolicyChangeClaims;
}

/** One period's difference split into its tax effect and its net effect. */
export interface AccountingPolicyChangePeriod {
  readonly tax: bigint;
  readonly net: bigint;
}

/** The figures in cents; the periods before this year are null when applied prospectively. */
export interface AccountingPolicyChangeChain {
  readonly earlier: AccountingPolicyChangePeriod | null;
  readonly prior: AccountingPolicyChangePeriod | null;
  readonly cumulative: bigint | null;
  readonly reserve: bigint;
  readonly retainedEarnings: bigint;
  readonly current: AccountingPolicyChangePeriod;
}

function period(difference: bigint, taxRate: bigint): AccountingPolicyChangePeriod {
  const tax = roundedUnits(difference * taxRate, BASIS_POINTS);
  return { tax, net: difference - tax };
}

/** The figures of one valid input in cents. */
export function accountingPolicyChangeChain(
  units: AccountingPolicyChangeUnits,
): AccountingPolicyChangeChain {
  const current = period(units.currentDifference, units.taxRate);
  if (!units.practicable) {
    const none = { earlier: null, prior: null, cumulative: null };
    return { ...none, reserve: 0n, retainedEarnings: 0n, current };
  }
  const earlier = period(units.earlierDifference, units.taxRate);
  const prior = period(units.priorDifference, units.taxRate);
  const cumulative = earlier.net + prior.net;
  const reserve = roundedUnits(cumulative * units.reserveRate, BASIS_POINTS);
  return { earlier, prior, cumulative, reserve, retainedEarnings: cumulative - reserve, current };
}

const yuan = (cents: bigint) => fixed(cents, 2);
const shown = (cents: bigint | null | undefined) =>
  cents === null || cents === undefined ? null : yuan(cents);

/** FA-36's figures and claims from a valid input. */
export function accountingPolicyChangeFigures(
  units: AccountingPolicyChangeUnits,
): AccountingPolicyChangeFigures {
  const chain = accountingPolicyChangeChain(units);
  return {
    status: "calculated",
    earlierTaxEffect: shown(chain.earlier?.tax),
    priorOpeningAdjustment: shown(chain.earlier?.net),
    priorTaxEffect: shown(chain.prior?.tax),
    priorNetProfitAdjustment: shown(chain.prior?.net),
    cumulativeEffect: shown(chain.cumulative),
    surplusReserveAdjustment: yuan(chain.reserve),
    retainedEarningsAdjustment: yuan(chain.retainedEarnings),
    currentTaxEffect: yuan(chain.current.tax),
    currentNetProfitEffect: yuan(chain.current.net),
    claims: accountingPolicyChangeClaims({
      cumulativeEffect: chain.cumulative,
      currentNetProfitEffect: chain.current.net,
    }),
  };
}
