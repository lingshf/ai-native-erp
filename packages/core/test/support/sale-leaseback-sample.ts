// FAMA-88 (D1336): FA-43's sample input as the core tests type it, and the helpers they share.
// The textbook's own sample (fa43-sale-leaseback.ts) is checked against the same numbers there.
import {
  calculateSaleLeaseback,
  type SaleLeasebackInput,
  type SaleLeasebackSaleFigures,
} from "@erp/core/contracts/sale-leaseback";
import { expect } from "vitest";

/** A sale; carrying amount 3,000,000, fair value 5,000,000, price 5,400,000; 480,000 × 10 at 5%. */
export const fa43Sample: SaleLeasebackInput = {
  transfer: "sale",
  carryingAmount: "3000000.00",
  fairValue: "5000000.00",
  price: "5400000.00",
  annualRent: "480000.00",
  term: "10",
  discountRate: "5.00",
};

/** The sample with some fields changed. */
export const withFa43 = (change: Partial<SaleLeasebackInput>): SaleLeasebackInput => ({
  ...fa43Sample,
  ...change,
});

/** "5400000.00" and "5400000" → 540000000n, whole cents; the cases type some without places. */
export function cents(text: string) {
  const [whole = "", fraction = ""] = text.split(".");
  return BigInt(whole + fraction.padEnd(2, "0"));
}

/** A sale's figures, or a failed test. */
export function saleFiguresOf(input: SaleLeasebackInput): SaleLeasebackSaleFigures {
  const result = calculateSaleLeaseback(input);
  if (result.status !== "calculated" || result.transfer !== "sale")
    throw new Error(`no sale figures for ${JSON.stringify(input)}`);
  return result;
}

/**
 * The table's relations on a sale: Dr = Cr, K = G + RT, G ≥ 0, RT ≥ 0, 0 ≤ ROU ≤ CA, 0 < M < FV,
 * L < P, and LL + LP = L above fair value (LL = M, LP = P − FV), otherwise LL = L and LP = 0.
 */
export function expectSaleRelations(input: SaleLeasebackInput) {
  const got = saleFiguresOf(input);
  const [l, m, rou, k, g, rt, ll, lp, total] = [
    got.presentValue,
    got.marketValue,
    got.rightOfUseAsset,
    got.totalGain,
    got.recognisedGain,
    got.retainedGain,
    got.leaseLiability,
    got.extraFinancing,
    got.entryTotal,
  ].map(cents) as bigint[] as [
    bigint,
    bigint,
    bigint,
    bigint,
    bigint,
    bigint,
    bigint,
    bigint,
    bigint,
  ];
  const [ca, fv, p] = [input.carryingAmount, input.fairValue, input.price].map(cents) as [
    bigint,
    bigint,
    bigint,
  ];
  expect(total).toBe(p + rou);
  expect(p + rou).toBe(ca + ll + lp + g);
  expect(k).toBe(g + rt);
  expect(g >= 0n && rt >= 0n).toBe(true);
  expect(rou >= 0n && rou <= ca).toBe(true);
  expect(m > 0n && m < fv && l < p).toBe(true);
  expect([ll, lp]).toEqual(p > fv ? [m, p - fv] : [l, 0n]);
}

/** The first whole-set rule broken, or an empty list. */
export function ruleOf(input: SaleLeasebackInput): string[] {
  const result = calculateSaleLeaseback(input);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}
