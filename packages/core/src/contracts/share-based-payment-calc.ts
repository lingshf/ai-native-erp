import { fixed, roundedUnits } from "./exact-decimal.ts";
import type { ShareBasedPaymentUnits } from "./share-based-payment-fields.ts";
import {
  type ShareBasedPaymentClaims,
  shareBasedPaymentClaims,
} from "./share-based-payment-claims.ts";

// FAMA-58 (D1217): FA-29's exact calculation. Amounts are whole cents, all BigInt: FV × Q × V × k
// in cents reaches about 5 × 10^16, beyond 2^53. Each year's cumulative cost is rounded once
// (half away from zero); the yearly expense is the exact difference, so the expenses always sum
// to C_n = FV × Q × V_n. The exercise figures are exact. The claim gate is called once.

/** One year of the vesting period, amounts in yuan. */
export interface ShareBasedPaymentYear {
  readonly year: number;
  /** Expected vesting persons at year end; the actual count in the last year. */
  readonly vesting: number;
  readonly cumulative: string;
  readonly expense: string;
}

/** The exercise entry, amounts in yuan; shares is a whole count. */
export interface ShareBasedPaymentExercise {
  readonly shares: string;
  readonly cash: string;
  readonly transfer: string;
  readonly shareCapital: string;
  readonly premium: string;
  readonly remaining: string;
}

/** Every shown figure as a decimal string or count. */
export interface ShareBasedPaymentFigures {
  readonly status: "calculated";
  readonly years: readonly ShareBasedPaymentYear[];
  /** V_n, the persons who actually vested. */
  readonly vested: number;
  /** ΣE_k = C_n. */
  readonly totalExpense: string;
  /** Null when no one exercised (M = 0). */
  readonly exercise: ShareBasedPaymentExercise | null;
  readonly claims: ShareBasedPaymentClaims;
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** V_k: G − P_k before the last year, G − L_n in it. */
function vestingCounts({ grantees, left, expected, vestingYears }: ShareBasedPaymentUnits) {
  return Array.from({ length: vestingYears }, (_, at) =>
    at < vestingYears - 1 ? grantees - (expected[at] ?? 0n) : grantees - (left[at] ?? 0n),
  );
}

/** C_k = FV × Q × V_k × k ÷ n, each rounded once to the cent. */
function cumulativeCosts(units: ShareBasedPaymentUnits, vesting: readonly bigint[]) {
  const perPerson = units.fairValue * units.optionsPerPerson;
  const years = BigInt(units.vestingYears);
  return vesting.map((persons, at) => roundedUnits(perPerson * persons * BigInt(at + 1), years));
}

/** The exercise entry for M > 0; the transfer is C_n's share of the M persons, exact. */
function exerciseFigures(units: ShareBasedPaymentUnits, total: bigint): ShareBasedPaymentExercise {
  const shares = units.exercisedPersons * units.optionsPerPerson;
  const cash = units.exercisePrice * shares;
  const transfer = units.fairValue * units.optionsPerPerson * units.exercisedPersons;
  const shareCapital = units.parValue * shares;
  return {
    shares: String(shares),
    cash: yuan(cash),
    transfer: yuan(transfer),
    shareCapital: yuan(shareCapital),
    premium: yuan(cash + transfer - shareCapital),
    remaining: yuan(total - transfer),
  };
}

/** FA-29's figures and claims from a valid input. */
export function shareBasedPaymentFigures(units: ShareBasedPaymentUnits): ShareBasedPaymentFigures {
  const vesting = vestingCounts(units);
  const cumulative = cumulativeCosts(units, vesting);
  const expenses = cumulative.map((cost, at) => cost - (cumulative[at - 1] ?? 0n));
  const total = cumulative.at(-1) ?? 0n;
  const vested = vesting.at(-1) ?? 0n;
  return {
    status: "calculated",
    years: vesting.map((persons, at) => ({
      year: at + 1,
      vesting: Number(persons),
      cumulative: yuan(cumulative[at] ?? 0n),
      expense: yuan(expenses[at] ?? 0n),
    })),
    vested: Number(vested),
    totalExpense: yuan(total),
    exercise: units.exercisedPersons > 0n ? exerciseFigures(units, total) : null,
    claims: shareBasedPaymentClaims({
      expenses,
      exercisedPersons: units.exercisedPersons,
      vested,
    }),
  };
}
