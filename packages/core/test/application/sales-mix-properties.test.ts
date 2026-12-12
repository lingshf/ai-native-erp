// FAMA-53 (D1174) AC 1: over 500 seeded random inputs of 2–6 products, the composite figures are
// the sums of the products', break-even pays the fixed costs exactly (Σ m·Q·cm = F, with F built
// as a whole number k of mix-unit contributions so Q is shown exactly), the revenues are F × S / W
// rounded once, and the target is the break-even of F + T.
import {
  calculateSalesMix,
  type SalesMixFigures,
  type SalesMixInput,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const MAX_AMOUNT = 99_999_999_999n;
const cents = (value: string) => BigInt(value.replace(".", ""));
const sum = (values: readonly bigint[]) => values.reduce((total, value) => total + value, 0n);

/** Up to 6 products with prices and costs below 10,000.00 and mixes 1–20. */
function randomProducts(next: Next) {
  return Array.from({ length: 2 + Number(next(5n)) }, () => ({
    price: twoPlaces(next(1_000_000n)),
    variableCost: twoPlaces(next(600_000n)),
    mix: String(1n + next(20n)),
  }));
}

function figuresOf(input: SalesMixInput): SalesMixFigures {
  const result = calculateSalesMix(input);
  if (result.status !== "calculated") throw new Error("field issues");
  return result;
}

/** W and S from the products, by the test's own sums. */
function composite(input: SalesMixInput) {
  const each = input.products.map((product) => ({
    mix: BigInt(product.mix),
    price: cents(product.price),
    margin: cents(product.price) - cents(product.variableCost),
  }));
  return {
    each,
    w: sum(each.map(({ mix, margin }) => mix * margin)),
    s: sum(each.map(({ mix, price }) => mix * price)),
  };
}

/** a / b to the nearest whole, halves away from zero; a, b ≥ 0. */
const rounded = (a: bigint, b: bigint) => (2n * a + b) / (2n * b);

function checkCase(next: Next) {
  const products = randomProducts(next);
  const { each, w, s } = composite({ products, fixedCosts: "0.00", targetProfit: null });
  if (w <= 0n) return undefined;
  // k mix units, kept within F's limit of 999,999,999.99.
  const k = next(1000n) % (MAX_AMOUNT / w + 1n);
  const fixedCosts = twoPlaces(k * w);
  const targetProfit = twoPlaces(next(10_000_000n));
  const input = { products, fixedCosts, targetProfit };
  const figures = figuresOf(input);
  expect(cents(figures.compositeMargin)).toBe(w);
  expect(cents(figures.compositePrice)).toBe(s);
  expect(figures.breakEven?.composite).toBe(`${k}.00`);
  const units = figures.breakEven?.units.map(cents) ?? [];
  // Units in hundredths, margins in cents: Σ m·Q·cm is F in ten-thousandths.
  expect(sum(units.map((unit, at) => unit * (each[at]?.margin ?? 0n)))).toBe(k * w * 100n);
  expect(cents(figures.breakEven?.revenue ?? "")).toBe(k * s);
  const needed = k * w + cents(targetProfit);
  expect(cents(figures.target?.revenue ?? "")).toBe(rounded(needed * s, w));
  expect(cents(figures.target?.composite ?? "")).toBe(rounded(needed * 100n, w));
  return figures;
}

describe("MA-22 break-even and target", () => {
  it("hold over 500 random inputs", () => {
    const next = seededGenerator(53);
    const results = Array.from({ length: 500 }, () => checkCase(next)).filter(Boolean);
    expect(results.length).toBeGreaterThan(300);
    const negative = results.filter((figures) => figures?.claims.margins === "someNegative");
    expect(negative.length).toBeGreaterThan(50);
  });
});
