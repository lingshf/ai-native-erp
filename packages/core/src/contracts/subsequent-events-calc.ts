import { fixed, roundedUnits } from "./exact-decimal.ts";
import { type SubsequentEventsClaims, subsequentEventsClaims } from "./subsequent-events-claims.ts";
import type { SubsequentEventsUnits } from "./subsequent-events-fields.ts";

// FAMA-66 (D1261 ③): FA-34's calculation (CAS 29). Amounts are whole cents and rates basis
// points, all BigInt. The tax and the surplus reserve are each rounded once, half a cent away
// from zero (roundedUnits); the net profit and the retained earnings are the remainders, so
// T + N = D and R + U = N always hold. A non-adjusting event changes nothing.

const BASIS_POINTS = 10_000n;

/** Every shown figure as a signed decimal string, and the claims. */
export interface SubsequentEventsFigures {
  readonly status: "calculated";
  /** D: the prior-year loss adjustment before tax; positive means more loss. */
  readonly lossAdjustment: string;
  /** T: the reduction of income tax expense, signed with D. */
  readonly taxExpenseReduction: string;
  /** N: the reduction of net profit, D − T. */
  readonly netProfitReduction: string;
  /** R: the reduction of the statutory surplus reserve. */
  readonly surplusReserveReduction: string;
  /** U: the reduction of retained earnings, N − R. */
  readonly retainedEarningsReduction: string;
  readonly claims: SubsequentEventsClaims;
}

/** The chain of adjustments in cents: D, then T and N, then R and U. */
export interface SubsequentEventsChain {
  readonly loss: bigint;
  readonly tax: bigint;
  readonly netProfit: bigint;
  readonly reserve: bigint;
  readonly retainedEarnings: bigint;
}

const NO_CHANGE: SubsequentEventsChain = {
  loss: 0n,
  tax: 0n,
  netProfit: 0n,
  reserve: 0n,
  retainedEarnings: 0n,
};

/** The adjustment chain of one valid input. */
export function subsequentEventsChain(units: SubsequentEventsUnits): SubsequentEventsChain {
  if (!units.conditionExisted) return NO_CHANGE;
  const loss = units.settlement - units.recognisedProvision;
  const tax = roundedUnits(loss * units.taxRate, BASIS_POINTS);
  const netProfit = loss - tax;
  const reserve = roundedUnits(netProfit * units.reserveRate, BASIS_POINTS);
  return { loss, tax, netProfit, reserve, retainedEarnings: netProfit - reserve };
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** FA-34's figures and claims from a valid input. */
export function subsequentEventsFigures(units: SubsequentEventsUnits): SubsequentEventsFigures {
  const chain = subsequentEventsChain(units);
  return {
    status: "calculated",
    lossAdjustment: yuan(chain.loss),
    taxExpenseReduction: yuan(chain.tax),
    netProfitReduction: yuan(chain.netProfit),
    surplusReserveReduction: yuan(chain.reserve),
    retainedEarningsReduction: yuan(chain.retainedEarnings),
    claims: subsequentEventsClaims({
      conditionExisted: units.conditionExisted,
      lossAdjustment: chain.loss,
    }),
  };
}
