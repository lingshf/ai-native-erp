// D1236: shared by MA-20 (economic order quantity) and MA-26 (optimal cash balance) so neither
// calculator imports the other's module.

/** ⌊√n⌋ for n ≥ 0 by Newton's method on whole numbers. */
export function integerSquareRoot(n: bigint): bigint {
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x;
}
