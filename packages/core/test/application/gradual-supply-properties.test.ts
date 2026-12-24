// FAMA-95 (D1353) AC 1 and 3: over 4,000 seeded random inputs (seed 95, drawn in the spirit of the
// PO's recompute script: costs log-uniform or small, daily output above usage nine times in ten)
// the page's result agrees with an oracle written from the task book's formulas, independent of
// the calculation's code. Each root value shown is √x rounded half up to 0.01, i.e.
// (v − ½)² ≤ x < (v + ½)² in hundredths, with x from Q itself for the peak stock Q·f (below Q),
// lots per year D ÷ Q and days per lot Q ÷ p, and TC² = 2KD·Kc·f = (2KD ÷ Q)²; each total is the
// acquisition cost plus the shown
// inventory cost; `cheaper` agrees with the totals bounded to 10⁻³⁰ wherever the bounds decide;
// `tradeOff` is judged on exact fractions. Every figure fits the task book's widths (宽度). The
// claims module is also checked directly where the totals tie or differ only beyond any display.
import {
  calculateGradualSupply as calculate,
  type GradualSupplyBuyFigures,
  type GradualSupplyInput,
} from "@erp/core/contracts/gradual-supply";
import { describe, expect, it } from "vitest";
import { gradualSupplyClaims } from "../../src/contracts/gradual-supply-claims.ts";
import { integerSquareRoot } from "../../src/contracts/integer-square-root.ts";
import { grouped } from "../support/gradual-supply.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
type Fraction = readonly [bigint, bigint];
const RUNS = 4_000;
const CENT_MAX = 99_999_999n;

/** A whole number from 1 to `max`, roughly log-uniform over `digits` digits. */
function logUniform(next: Next, digits: bigint, max: bigint) {
  const low = 10n ** next(digits);
  const value = low + next(9n * low);
  return value > max ? max : value;
}

/** One random input in its units; small costs four times in ten, as the script draws them. */
function draw(next: Next) {
  const cents = () => logUniform(next, 8n, CENT_MAX);
  const d = cents();
  const above = d + cents();
  const p = next(10n) < 9n ? (above > CENT_MAX ? CENT_MAX : above) : 1n + next(d);
  const small = next(10n) < 4n;
  return {
    D: logUniform(next, 7n, 9_999_999n),
    d,
    p,
    r: 1n + next(10_000n),
    Km: small ? 100n + next(99_901n) : cents(),
    Um: small ? 100n + next(1_901n) : cents(),
    Kb: small ? 100n + next(9_901n) : cents(),
    Ub: small ? 100n + next(1_901n) : cents(),
  };
}
type Drawn = ReturnType<typeof draw>;
/** A drawn input as text for failure messages; JSON cannot write a bigint. */
const described = (v: Drawn) =>
  JSON.stringify(v, (_, value) => (typeof value === "bigint" ? String(value) : value));

const asInput = (v: Drawn): GradualSupplyInput => ({
  annualDemand: String(v.D),
  dailyUsage: twoPlaces(v.d),
  carryingRate: twoPlaces(v.r),
  setupCost: twoPlaces(v.Km),
  makeUnitCost: twoPlaces(v.Um),
  dailyOutput: twoPlaces(v.p),
  orderCost: twoPlaces(v.Kb),
  buyUnitPrice: twoPlaces(v.Ub),
});

/**
 * The task book's squares in yuan and pieces: Q² = 2KD ÷ (Kc·f), TC² = 2KD·Kc·f (= (2KD ÷ Q)²),
 * peak stock Q·f (below Q while f < 1), average stock half of it and lots per year D ÷ Q.
 */
function squaresOf(D: bigint, K: bigint, U: bigint, r: bigint, f: Fraction) {
  const twoKD: Fraction = [2n * K * D, 100n];
  const kcf: Fraction = [U * r * f[0], 100n * 10_000n * f[1]];
  const lot: Fraction = [twoKD[0] * kcf[1], twoKD[1] * kcf[0]];
  const peak: Fraction = [lot[0] * f[0] ** 2n, lot[1] * f[1] ** 2n];
  return {
    lot,
    peakStock: peak,
    averageStock: [peak[0], peak[1] * 4n] as Fraction,
    lotsPerYear: [D ** 2n * lot[1], lot[0]] as Fraction,
    inventoryCost: [twoKD[0] * kcf[0], twoKD[1] * kcf[1]] as Fraction,
  };
}
type Squares = ReturnType<typeof squaresOf>;

/**
 * Whether "v" is √x half up to 0.01: (2v − 1)² ≤ 4x·10⁴ < (2v + 1)², v in hundredths. At v = 0 the
 * lower bound is −½ and holds for every x ≥ 0, so only the upper bound is checked.
 */
function roundsTo(shown: string, [n, d]: Fraction) {
  const v = BigInt(shown.replace(".", ""));
  const four = 4n * n * 10_000n;
  const aboveLow = v === 0n || (2n * v - 1n) ** 2n * d <= four;
  return aboveLow && four < (2n * v + 1n) ** 2n * d;
}

/** A total D·U + √TC² bounded to 10⁻³⁰ yuan: [low, low + 1]. */
function totalBounds(acquisitionCents: bigint, [n, d]: Fraction) {
  const scale = 10n ** 30n;
  return acquisitionCents * 10n ** 28n + integerSquareRoot((n * scale * scale) / d);
}

const sign = (value: bigint) => (value > 0n ? 1 : value < 0n ? -1 : 0);
const compare = ([a, b]: Fraction, [c, d]: Fraction) => sign(a * d - c * b);
const width = (value: string) => grouped(value).length;
const cents = (value: string) => BigInt(value.replace(".", ""));

/** Every root value in a column is its exact square's root, half up to 0.01. */
function expectRoots(shown: GradualSupplyBuyFigures, squares: Squares, at: string) {
  for (const key of Object.keys(squares) as (keyof Squares)[])
    expect(roundsTo(shown[key], squares[key]), `${key} ${at}`).toBe(true);
}

/** Each total is the two shown costs added, and every figure fits the task book's 21 characters. */
function expectTotals(column: GradualSupplyBuyFigures, at: string) {
  const sum = cents(column.acquisitionCost) + cents(column.inventoryCost);
  expect(column.totalCost, at).toBe(twoPlaces(sum));
  for (const value of Object.values(column)) expect(width(value), at).toBeLessThanOrEqual(21);
}

describe("MA-44 properties", () => {
  const next = seededGenerator(95);
  const cases = Array.from({ length: RUNS }, () => draw(next));
  const seen = new Set<string>();

  it("agrees with the oracle on every random input", () => {
    for (const v of cases) {
      const result = calculate(asInput(v));
      if (v.p <= v.d) {
        expect(result.status).toBe("invalid");
        seen.add("rule");
        continue;
      }
      if (result.status !== "calculated") throw new Error(described(v));
      const at = described(v);
      const make = squaresOf(v.D, v.Km, v.Um, v.r, [v.p - v.d, v.p]);
      const buy = squaresOf(v.D, v.Kb, v.Ub, v.r, [1n, 1n]);
      expectRoots(result.make, make, at);
      expectRoots(result.buy, buy, at);
      // Days per lot Q ÷ p, with p in hundredths of a piece.
      const days: Fraction = [make.lot[0] * 10_000n, make.lot[1] * v.p ** 2n];
      expect(roundsTo(result.make.deliveryDays, days), `deliveryDays ${at}`).toBe(true);
      expectTotals(result.make, at);
      expectTotals(result.buy, at);
      const acquisition = sign(v.D * v.Um - v.D * v.Ub);
      const inventory = compare(make.inventoryCost, buy.inventoryCost);
      expect(result.claims.tradeOff, at).toBe(acquisition * inventory < 0 ? "yes" : "no");
      const low = totalBounds(v.D * v.Um, make.inventoryCost);
      const high = totalBounds(v.D * v.Ub, buy.inventoryCost);
      if (low + 1n < high) expect(result.claims.cheaper).toBe("make");
      if (high + 1n < low) expect(result.claims.cheaper).toBe("buy");
      seen.add(`${result.claims.cheaper} ${result.claims.tradeOff}`);
    }
  });

  it("reaches the rule and both cheaper options with and without a trade-off", () => {
    expect([...seen].sort()).toEqual(
      expect.arrayContaining(["buy no", "buy yes", "make no", "make yes", "rule"]),
    );
  });
});

describe("MA-44 claims on exact totals", () => {
  const basis = (acquisition: bigint, numerator: bigint, denominator = 1n) => ({
    acquisition,
    inventorySquared: { numerator, denominator },
  });

  it.each([
    ["equal totals with roots", basis(100n, 25n), basis(103n, 4n), "same", "yes"],
    ["equal totals, no inventory", basis(7n, 0n), basis(7n, 0n), "same", "no"],
    [
      "a root beyond any display",
      basis(100n, 10n ** 40n + 1n, 10n ** 36n),
      basis(200n, 0n),
      "buy",
      "yes",
    ],
    ["c + √A = 0 and B > 0", basis(0n, 0n), basis(0n, 1n), "make", "no"],
    ["c + √A < 0", basis(0n, 1n), basis(5n, 0n), "make", "yes"],
    ["√20,000 against 141", basis(0n, 20_000n), basis(141n, 0n), "buy", "yes"],
    ["100 + √20,000 against 241", basis(100n, 20_000n), basis(241n, 0n), "buy", "yes"],
    ["100 + √20,000 against 242", basis(100n, 20_000n), basis(242n, 0n), "make", "yes"],
  ] as const)("%s", (_, make, buy, cheaper, tradeOff) => {
    expect(gradualSupplyClaims(make, buy)).toEqual({ cheaper, tradeOff });
  });
});
