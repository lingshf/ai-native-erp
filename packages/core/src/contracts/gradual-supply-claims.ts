// FAMA-95 (D1353): MA-44's two claims, decided only here and only on exact values. A total is a
// whole number of cents plus a square root, so `cheaper` compares Dm·Um + √A with Db·Ub + √B by
// moving terms and squaring, with whole numbers and fractions only. The page, the demo answer and
// the Copilot instruction read `result.claims` and never judge again.

/** Every value each claim can take. */
export const gradualSupplyClaimValues = {
  cheaper: ["make", "buy", "same"],
  tradeOff: ["yes", "no"],
} as const;
export type GradualSupplyCheaper = (typeof gradualSupplyClaimValues)["cheaper"][number];
export type GradualSupplyTradeOff = (typeof gradualSupplyClaimValues)["tradeOff"][number];

export interface GradualSupplyClaims {
  /** Which option has the lower exact total cost, or `same`. */
  readonly cheaper: GradualSupplyCheaper;
  /** Whether one option costs less to acquire and the other less to hold. */
  readonly tradeOff: GradualSupplyTradeOff;
}

/** An exact non-negative fraction; the denominator is positive. */
export interface GradualSupplyRatio {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/** One option's exact costs: acquisition in cents and the inventory cost squared in cents². */
export interface GradualSupplyCostBasis {
  readonly acquisition: bigint;
  readonly inventorySquared: GradualSupplyRatio;
}

type Sign = -1 | 0 | 1;
const signOf = (value: bigint): Sign => (value > 0n ? 1 : value < 0n ? -1 : 0);

/** sign(a − b) for two fractions. */
const compare = (a: GradualSupplyRatio, b: GradualSupplyRatio) =>
  signOf(a.numerator * b.denominator - b.numerator * a.denominator);

/** sign(m + n√a): when the two terms differ in sign, the larger square decides. */
function signWithRoot(m: GradualSupplyRatio, n: bigint, a: GradualSupplyRatio): Sign {
  const rational = signOf(m.numerator);
  const root = a.numerator === 0n ? 0 : signOf(n);
  if (root === 0 || rational === root) return rational || root;
  if (rational === 0) return root;
  const squares = signOf(
    m.numerator * m.numerator * a.denominator - n * n * a.numerator * m.denominator * m.denominator,
  );
  return squares > 0 ? rational : squares < 0 ? root : 0;
}

/** sign(make total − buy total) = sign(c + √A − √B), with c the acquisition difference. */
function totalSign(make: GradualSupplyCostBasis, buy: GradualSupplyCostBasis): Sign {
  const c = make.acquisition - buy.acquisition;
  const a = make.inventorySquared;
  const b = buy.inventorySquared;
  const left = signWithRoot({ numerator: c, denominator: 1n }, 1n, a);
  if (left <= 0) return b.numerator > 0n ? -1 : left;
  // c + √A > 0 and √B ≥ 0, so compare their squares: c² + A − B + 2c√A.
  const denominator = a.denominator * b.denominator;
  const numerator = c * c * denominator + a.numerator * b.denominator - b.numerator * a.denominator;
  return signWithRoot({ numerator, denominator }, 2n * c, a);
}

const cheaperBySign = { [-1]: "make", 0: "same", 1: "buy" } as const;

/** The two claims from the two options' exact costs. */
export function gradualSupplyClaims(
  make: GradualSupplyCostBasis,
  buy: GradualSupplyCostBasis,
): GradualSupplyClaims {
  const acquisition = signOf(make.acquisition - buy.acquisition);
  const inventory = compare(make.inventorySquared, buy.inventorySquared);
  return {
    cheaper: cheaperBySign[totalSign(make, buy)],
    tradeOff: acquisition * inventory < 0 ? "yes" : "no",
  };
}
