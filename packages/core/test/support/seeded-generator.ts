// A seeded linear congruential generator for property tests: the same cases on every run. `next(b)`
// is a whole number from 0 to b − 1.
export function seededGenerator(seed: number): (bound: bigint) => bigint {
  let state = BigInt(seed);
  return (bound) => {
    state = (state * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
    return (state >> 11n) % bound;
  };
}

/** Whole hundredths as a two-place decimal string, e.g. 12345n → "123.45". */
export const twoPlaces = (hundredths: bigint) =>
  `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, "0")}`;
