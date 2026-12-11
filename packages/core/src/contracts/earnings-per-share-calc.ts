import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-46 (D1135 ③): FA-23's exact layer and its shown layer. Amounts arrive as whole cents and
// share counts as whole shares; everything derived from them (weighted shares, the options'
// incremental shares, a bond's interest after tax, every earnings per share) is an exact fraction,
// and ranking and each trial compare exact values. Only the shown layer rounds, half away from
// zero to two places. The shown layer is both the page's result and the interpret context's.

export type PotentialShareId = "O1" | "O2" | "C1" | "C2";

export interface EarningsPerShareBasis {
  readonly profit: bigint;
  readonly preferredDividends: bigint;
  readonly openingShares: bigint;
  /** In month order, ties in input order. */
  readonly changes: readonly { readonly month: number; readonly shares: bigint }[];
  readonly options: readonly {
    readonly count: bigint;
    readonly exercisePrice: bigint;
    readonly averagePrice: bigint;
  }[];
  readonly convertibles: readonly {
    readonly interest: bigint;
    /** Hundredths of a percent: 25% is 2,500. */
    readonly taxRate: bigint;
    readonly shares: bigint;
  }[];
}

/** `n / d` with `d > 0`; never reduced, BigInt keeps it exact at case 10's size. */
export interface Fraction {
  readonly n: bigint;
  readonly d: bigint;
}
const fraction = (n: bigint, d = 1n): Fraction => (d < 0n ? { n: -n, d: -d } : { n, d });
const plus = (a: Fraction, b: Fraction) => fraction(a.n * b.d + b.n * a.d, a.d * b.d);
const over = (a: Fraction, b: Fraction) => fraction(a.n * b.d, a.d * b.n);
export const below = (a: Fraction, b: Fraction) => a.n * b.d < b.n * a.d;
const compare = (a: Fraction, b: Fraction) => (below(a, b) ? -1 : below(b, a) ? 1 : 0);

/** One option or bond: what it adds to earnings (cents) and shares; `ranked` enters the trials. */
export interface PotentialShares {
  readonly id: PotentialShareId;
  readonly ranked: boolean;
  readonly earnings: Fraction;
  readonly shares: Fraction;
}
export interface DilutionStepExact extends PotentialShares {
  /** Incremental earnings per share, then the trial's EPS; null when the item is not ranked. */
  readonly eps: Fraction | null;
  readonly epsAfter: Fraction | null;
  readonly included: boolean;
  /** Tried, and the trial's EPS equals the EPS before it exactly: neither dilutive nor antidilutive. */
  readonly unchanged: boolean;
}
export interface EarningsPerShareExact {
  readonly available: Fraction;
  readonly weightedShares: Fraction;
  readonly basic: Fraction;
  readonly steps: readonly DilutionStepExact[];
  readonly diluted: Fraction;
}

const ZERO = fraction(0n);
const percentRest = (taxRate: bigint) => fraction(10_000n - taxRate, 10_000n);
const times = (a: Fraction, b: Fraction) => fraction(a.n * b.n, a.d * b.d);

/** N₀ + Σ s × (13 − m) / 12: a change made at the start of month m counts for 13 − m months. */
function weightedShares({ openingShares, changes }: EarningsPerShareBasis): Fraction {
  const months = changes.reduce((sum, { month, shares }) => sum + shares * BigInt(13 - month), 0n);
  return fraction(openingShares * 12n + months, 12n);
}

/** Options rank only when the average price is above the exercise price: n − n × K / P shares. */
function optionShares({ options }: EarningsPerShareBasis): PotentialShares[] {
  return options.map(({ count, exercisePrice, averagePrice }, index) => {
    const ranked = averagePrice > exercisePrice;
    const shares = ranked ? fraction(count * (averagePrice - exercisePrice), averagePrice) : ZERO;
    return { id: `O${index + 1}` as PotentialShareId, ranked, earnings: ZERO, shares };
  });
}

/** A bond adds its interest after tax, kept exact (case 12), and its conversion shares. */
function bondShares({ convertibles }: EarningsPerShareBasis): PotentialShares[] {
  return convertibles.map(({ interest, taxRate, shares }, index) => ({
    id: `C${index + 1}` as PotentialShareId,
    ranked: true,
    earnings: times(fraction(interest), percentRest(taxRate)),
    shares: fraction(shares),
  }));
}

/**
 * Ranked items by incremental EPS, ties in input order; each kept only if EPS strictly falls.
 * AUDIT-07 (D1157): one exact comparison sorts each trial into falls (`included`), stays equal
 * (`unchanged`) or rises (neither); nothing rounded is compared. `unchanged` → claims `noEffect`
 * → ✦ "leaves EPS unchanged", page `eps.conclusion.noEffect`; a rise → claims `antidilutive` →
 * ✦ "EPS rises", page `eps.conclusion.excluded`.
 */
function dilute(available: Fraction, weighted: Fraction, items: readonly PotentialShares[]) {
  const withEps = items.map((item) => ({
    ...item,
    eps: item.ranked ? over(item.earnings, item.shares) : null,
  }));
  const ranked = withEps
    .flatMap(({ eps, ...item }) => (eps ? [{ ...item, eps }] : []))
    .sort((a, b) => compare(a.eps, b.eps));
  let current = { earnings: available, shares: weighted, eps: over(available, weighted) };
  const trials = ranked.map((item): DilutionStepExact => {
    const earnings = plus(current.earnings, item.earnings);
    const shares = plus(current.shares, item.shares);
    const epsAfter = over(earnings, shares);
    const order = compare(epsAfter, current.eps);
    if (order < 0) current = { earnings, shares, eps: epsAfter };
    return { ...item, epsAfter, included: order < 0, unchanged: order === 0 };
  });
  const unranked = withEps
    .filter((item) => !item.ranked)
    .map((item) => ({ ...item, epsAfter: null, included: false, unchanged: false }));
  return { steps: [...trials, ...unranked], diluted: current.eps };
}

/** The exact figures every shown figure and every claim is taken from. */
export function earningsPerShareExact(basis: EarningsPerShareBasis): EarningsPerShareExact {
  const available = fraction(basis.profit - basis.preferredDividends);
  const weighted = weightedShares(basis);
  const items = [...optionShares(basis), ...bondShares(basis)];
  const { steps, diluted } = dilute(available, weighted, items);
  return { available, weightedShares: weighted, basic: over(available, weighted), steps, diluted };
}

/** Cents (or cents per share) to two places; share counts to two places of a share. */
const money = ({ n, d }: Fraction) => fixed(roundedUnits(n, d), 2);
const shareCount = ({ n, d }: Fraction) => fixed(roundedUnits(n * 100n, d), 2);
const moneyOrNull = (value: Fraction | null) => value && money(value);

export interface DilutionStepFigures {
  readonly id: PotentialShareId;
  readonly ranked: boolean;
  readonly incrementalEarnings: string;
  readonly incrementalShares: string;
  readonly incrementalEps: string | null;
  readonly epsAfter: string | null;
  readonly included: boolean;
  readonly unchanged: boolean;
}
/** Exactly the keys of the result (D1135 ④); `steps` in trial order, unranked options last. */
export interface EarningsPerShareFigures {
  readonly status: "ok";
  readonly available: string;
  readonly weightedShares: string;
  readonly basic: string;
  readonly steps: readonly DilutionStepFigures[];
  readonly diluted: string;
  readonly loss: boolean;
}

const stepShown = (step: DilutionStepExact): DilutionStepFigures => ({
  id: step.id,
  ranked: step.ranked,
  incrementalEarnings: money(step.earnings),
  incrementalShares: shareCount(step.shares),
  incrementalEps: moneyOrNull(step.eps),
  epsAfter: moneyOrNull(step.epsAfter),
  included: step.included,
  unchanged: step.unchanged,
});

/** The result as shown: the exact figures rounded only now. */
export function earningsPerShareShown(basis: EarningsPerShareBasis): EarningsPerShareFigures {
  const exact = earningsPerShareExact(basis);
  return {
    status: "ok",
    available: money(exact.available),
    weightedShares: shareCount(exact.weightedShares),
    basic: money(exact.basic),
    steps: exact.steps.map(stepShown),
    diluted: money(exact.diluted),
    loss: exact.available.n < 0n,
  };
}
