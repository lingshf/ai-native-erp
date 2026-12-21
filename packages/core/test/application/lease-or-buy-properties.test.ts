// FAMA-77 (D1311) AC 1: over 20,000 seeded random inputs (seed 77) the page's result equals an
// independent oracle written from the task book's 计算 table, rounding half a cent away from zero
// once at each marked place: AF as a sum of discount terms rather than the closed form, so r = 0
// needs no special case. On every result the identities hold to the cent, every row stays within
// the 宽度 bounds, grouped rows are at most 15 characters and the claims are the gate's (NAL > 0,
// G > 0). All four claim cells occur, and a lease term past the tax life is refused.
import { calculateLeaseOrBuy, type LeaseOrBuyInput } from "@erp/core/contracts/lease-or-buy";
import { describe, expect, it } from "vitest";
import { cellOf, everyCell, refused, rowsOf, units } from "../support/lease-or-buy.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const R = 10_000n;

const cents = (text: string) => BigInt(text.replace(".", ""));
const abs = (x: bigint) => (x < 0n ? -x : x);
const signed = (value: bigint) => `${value < 0n ? "-" : ""}${twoPlaces(abs(value))}`;
const fourPlaces = (value: bigint) => `${value / R}.${String(value % R).padStart(4, "0")}`;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** x ÷ d (d > 0) rounded half away from zero. */
const halfAway = (x: bigint, d: bigint) => (x < 0n ? -1n : 1n) * ((2n * abs(x) + d) / (2n * d));

/** A value from `low` to `high` of a random magnitude that often lands on either end. */
function amount(next: Next, low: bigint, high: bigint) {
  const roll = next(8n);
  if (roll < 2n) return roll === 0n ? low : high;
  const top = 10n ** inRange(next, 0n, 11n);
  return inRange(next, low, top < high ? (top > low ? top : low) : high);
}

function randomInput(next: Next): LeaseOrBuyInput {
  const taxLife = amount(next, 1n, 50n);
  // One input in eight draws the lease term freely, so some break the whole-set rule.
  const leaseTerm = next(8n) === 0n ? amount(next, 1n, 50n) : amount(next, 1n, taxLife);
  return {
    purchaseCost: twoPlaces(amount(next, 1n, 9_999_999_999n)),
    taxLife: String(taxLife),
    leaseTerm: String(leaseTerm),
    annualRent: twoPlaces(amount(next, 1n, 999_999_999n)),
    residualProceeds: twoPlaces(amount(next, 0n, 9_999_999_999n)),
    taxRate: twoPlaces(amount(next, 0n, 9_999n)),
    borrowingRate: twoPlaces(amount(next, 0n, R)),
    residualRate: twoPlaces(amount(next, 0n, R)),
  };
}

/** AF = Σ (1 + r)^−k for k = 1..n with r = a ÷ s, exact, then to 0.0001. */
function annuityFactor(a: bigint, s: bigint, n: bigint) {
  let sum = 0n;
  for (let k = 1n; k <= n; k++) sum = sum * (s + a) + s ** k;
  return halfAway(R * sum, (s + a) ** n);
}

/** The task book's rows (D1311 计算): amounts in cents, r in hundredths of a percent, factors in 0.0001. */
function oracleRows(input: LeaseOrBuyInput) {
  const [p, , , l, rv, t, rd, rp] = Object.values(input).map(cents) as bigint[];
  const [taxLife, n] = [BigInt(input.taxLife), BigInt(input.leaseTerm)];
  const af = annuityFactor(rd * (R - t), R * R, n);
  const df = halfAway(R * R ** n, (R + rp) ** n);
  const d = halfAway(p, taxLife);
  const s = halfAway(d * t, R);
  const pvs = halfAway(s * af, R);
  const bv = halfAway(p * (taxLife - n), taxLife);
  const tg = halfAway((rv - bv) * t, R);
  const pvr = halfAway((rv - tg) * df, R);
  const la = halfAway(l * (R - t), R);
  const pvl = halfAway(la * af, R);
  const r = halfAway(rd * (R - t), R);
  return { r, af, df, d, s, pvs, bv, g: rv - bv, tg, rc: rv - tg, pvr, pc: p - pvs - pvr, la, pvl };
}

/** The task book's figures and claims, keys in the result's order. */
function oracle(input: LeaseOrBuyInput) {
  const { r, af, df, ...amounts } = oracleRows(input);
  const nal = amounts.pc - amounts.pvl;
  const [d, s, pvs, bv, g, tg, rc, pvr, pc, la, pvl] = Object.values(amounts).map(signed);
  return {
    status: "calculated",
    afterTaxBorrowingRate: twoPlaces(r),
    annuityFactor: fourPlaces(af),
    discountFactor: fourPlaces(df),
    annualDepreciation: d,
    depreciationTaxShield: s,
    pvTaxShields: pvs,
    bookValueAtEnd: bv,
    disposalGain: g,
    gainTax: tg,
    afterTaxResidual: rc,
    pvResidual: pvr,
    netCostOfBuying: pc,
    afterTaxRent: la,
    pvAfterTaxRent: pvl,
    netAdvantageOfLeasing: signed(nal),
    claims: {
      decision: nal > 0n ? "leaseBetter" : "leaseNotBetter",
      residualTax: amounts.g > 0n ? "gainTaxed" : "noGainTax",
    },
  };
}

const next = seededGenerator(77);
const drawn = Array.from({ length: RUNS }, () => randomInput(next));
const valid = (input: LeaseOrBuyInput) => BigInt(input.leaseTerm) <= BigInt(input.taxLife);
const inputs = drawn.filter(valid);
const where = (input: LeaseOrBuyInput) => `input ${JSON.stringify(input)}`;
const within = (value: bigint, low: bigint, high: bigint) => low <= value && value <= high;

describe("MA-34 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order; n > T is refused", () => {
    for (const input of drawn) {
      const expected = valid(input) ? oracle(input) : refused;
      expect(JSON.stringify(calculateLeaseOrBuy(input)), where(input)).toBe(
        JSON.stringify(expected),
      );
    }
    expect(drawn.length - inputs.length).toBeGreaterThan(0);
  });

  it("each result: the table adds up and every row stays within the 宽度 bounds", () => {
    for (const input of inputs) {
      const [, af, df, d, s, pvs, bv, g, tg, rc, pvr, pc, , pvl, nal] = rowsOf(input).map(units);
      const [p, rv] = [input.purchaseCost, input.residualProceeds].map(cents) as bigint[];
      const n = BigInt(input.leaseTerm);
      const facts = [
        g === rv - bv && rc === rv - tg && pc === p - pvs - pvr && nal === pc - pvl,
        within(bv, 0n, p) && within(d, 0n, p) && within(s, 0n, d),
        within(af, 0n, n * R) && within(df, 0n, R) && within(rc, 0n, 9_999_999_999n),
        within(pvs, 0n, p + 26n) && within(pc, -10_000_000_025n, p),
        within(pvl, 0n, 49_999_999_950n) && within(nal, -59_999_999_975n, 9_999_999_998n),
      ];
      expect(facts, where(input)).toEqual([true, true, true, true, true]);
    }
  });

  it("each result: every grouped row is at most 15 characters", () => {
    for (const input of inputs) {
      const widest = Math.max(...rowsOf(input).map((row) => row.length));
      expect(widest, where(input)).toBeLessThanOrEqual(15);
    }
  });

  it("all four claim cells occur", () => {
    const cells = new Set(inputs.map(cellOf));
    expect([...cells].sort()).toEqual([...everyCell].sort());
  });
});
