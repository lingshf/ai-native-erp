// FAMA-55 (D1192 ②, the task book's "口径"): a test-only two-step impairment test written apart
// from the calculation. Step 1 tests the assets without goodwill and allocates L1 = ΣCA − RA;
// step 2 tests the group with goodwill at the carrying amounts after step 1, writes goodwill off
// first and allocates the rest within each asset's remaining room. The allocation is water-filling:
// assets with no room bear nothing; the others are capped one at a time in order of room per unit
// of carrying amount, and the last open set shares what is left by cumulative rounding.

export interface TwoStepAsset {
  readonly carrying: bigint;
  /** Fair value less costs of disposal; null when it cannot be measured. */
  readonly netFairValue: bigint | null;
}
export interface TwoStepInput {
  readonly goodwill: bigint;
  readonly recoverable: bigint;
  readonly assets: readonly TwoStepAsset[];
}
interface Allocated {
  readonly losses: bigint[];
  readonly unallocated: bigint;
}
export interface TwoStepResult {
  readonly step1: Allocated & { readonly difference: bigint };
  readonly step2: Allocated & { readonly difference: bigint; readonly goodwillLoss: bigint };
  /** Both steps together: goodwill's loss, each asset's loss and what is left unallocated. */
  readonly goodwillLoss: bigint;
  readonly losses: bigint[];
  readonly unallocated: bigint;
}

const total = (values: readonly bigint[]) => values.reduce((a, b) => a + b, 0n);
const atLeastZero = (value: bigint) => (value > 0n ? value : 0n);
/** round(numerator / denominator) half away from zero, both non-negative. */
const rounded = (numerator: bigint, denominator: bigint) =>
  (2n * numerator + denominator) / (2n * denominator);

/** Cumulative rounding of `amount` over `weights` in input order. */
function cumulativeShares(amount: bigint, weights: readonly bigint[]): bigint[] {
  const whole = total(weights);
  let running = 0n;
  return weights.map((weight) => {
    const before = rounded(amount * running, whole);
    running += weight;
    return rounded(amount * running, whole) - before;
  });
}

/** Allocate `amount` by `weights`, each bearing at most its `room`. */
export function waterFill(amount: bigint, weights: readonly bigint[], rooms: readonly bigint[]) {
  const losses = weights.map(() => 0n);
  const byRoom = (a: number, b: number) => {
    const left = (rooms[a] ?? 0n) * (weights[b] ?? 0n);
    const right = (rooms[b] ?? 0n) * (weights[a] ?? 0n);
    return left < right ? -1 : left > right ? 1 : a - b;
  };
  let open = weights.map((_, at) => at).filter((at) => (rooms[at] ?? 0n) > 0n);
  let rest = amount;
  for (const at of [...open].sort(byRoom)) {
    const weight = weights[at] ?? 0n;
    const room = rooms[at] ?? 0n;
    if (rest === 0n || rest * weight <= room * total(open.map((i) => weights[i] ?? 0n))) break;
    losses[at] = room;
    rest -= room;
    open = open.filter((i) => i !== at);
  }
  if (rest > 0n && open.length > 0) {
    const shares = cumulativeShares(
      rest,
      open.map((at) => weights[at] ?? 0n),
    );
    open.forEach((at, index) => {
      losses[at] = shares[index] ?? 0n;
    });
    rest = 0n;
  }
  return { losses, unallocated: rest };
}

const floorOf = ({ netFairValue }: TwoStepAsset) => atLeastZero(netFairValue ?? 0n);

/** ASBE 8 article 25's order: the assets without goodwill first, then the group with it. */
export function twoStepImpairment({ goodwill, recoverable, assets }: TwoStepInput): TwoStepResult {
  const carrying = assets.map((asset) => asset.carrying);
  const rooms = assets.map((asset) => atLeastZero(asset.carrying - floorOf(asset)));
  const difference1 = atLeastZero(total(carrying) - recoverable);
  const step1 = waterFill(difference1, carrying, rooms);
  const carrying1 = carrying.map((value, at) => value - (step1.losses[at] ?? 0n));
  const rooms1 = rooms.map((room, at) => room - (step1.losses[at] ?? 0n));
  const difference2 = atLeastZero(goodwill + total(carrying1) - recoverable);
  const goodwillLoss = difference2 < goodwill ? difference2 : goodwill;
  const step2 = waterFill(difference2 - goodwillLoss, carrying1, rooms1);
  return {
    step1: { ...step1, difference: difference1 },
    step2: { ...step2, difference: difference2, goodwillLoss },
    goodwillLoss,
    losses: step1.losses.map((loss, at) => loss + (step2.losses[at] ?? 0n)),
    unallocated: step2.unallocated,
  };
}
