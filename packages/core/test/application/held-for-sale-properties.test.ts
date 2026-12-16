// FAMA-64 (D1256) AC 1, 3 and 4: over 20,000 seeded random inputs (seed 64) the page's result
// equals an independent oracle written from the task book's formulas — the whole-set rules in
// their order book_value_negative, classification_net_negative, closing_net_negative, else every
// figure and both claims — and on every calculated result CA1 = CA0 − L1 + R, R ≤ L0, U ≥ 0,
// net = BV − CA1 = L0 + L1 − R, CA1 ≤ BV and every figure within [0, M]. The seven reachable
// branches all occur and (none, reversal) never does.
import { calculateHeldForSale, type HeldForSaleInput } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../support/held-for-sale.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX = 99_999_999_999n;
/** Each whole-set rule is broken by one cent this often, in percent, so all three meet at times. */
const BREAK = 10n;

const cents = (text: string) => BigInt(text.replace(".", ""));
const min = (a: bigint, b: bigint) => (a < b ? a : b);
const max = (a: bigint, b: bigint) => (a > b ? a : b);
/** true with probability percent ÷ 100. */
const chance = (next: Next, percent: bigint) => next(100n) < percent;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** A fair value and costs to sell with the given net, or one cent too many costs now and then. */
function pair(next: Next, net: bigint, top: bigint): [bigint, bigint] {
  const costs = inRange(next, 0n, min(top, MAX - net));
  const fairValue = net + costs;
  return chance(next, BREAK) && fairValue < MAX ? [fairValue, fairValue + 1n] : [fairValue, costs];
}

/** A closing net amount that often lands on the classification carrying amount or book value. */
function closingNet(next: Next, carrying: bigint, bookValue: bigint, top: bigint) {
  const roll = next(10n);
  if (roll === 0n) return carrying;
  if (roll === 1n) return bookValue;
  return inRange(next, 0n, max(top, bookValue));
}

/** One input: a magnitude, the book value, then each date's pair. */
function randomInput(next: Next): HeldForSaleInput {
  const top = min(10n ** inRange(next, 2n, 11n), MAX);
  const cost = inRange(next, 1n, top);
  const depreciation = chance(next, 10n) ? 0n : inRange(next, 0n, cost);
  const rest = cost - depreciation;
  const prior = chance(next, 5n) ? rest : inRange(next, 0n, rest);
  const impairment = chance(next, BREAK) && rest < MAX ? rest + 1n : prior;
  const bookValue = max(rest - impairment, 0n);
  const net0 = chance(next, 15n) ? bookValue : inRange(next, 0n, top);
  const [fv0, cs0] = pair(next, net0, top);
  const [fv1, cs1] = pair(next, closingNet(next, min(bookValue, net0), bookValue, top), top);
  return {
    cost: twoPlaces(cost),
    accumulatedDepreciation: twoPlaces(depreciation),
    priorImpairment: twoPlaces(impairment),
    classificationFairValue: twoPlaces(fv0),
    classificationCostsToSell: twoPlaces(cs0),
    closingFairValue: twoPlaces(fv1),
    closingCostsToSell: twoPlaces(cs1),
  };
}

/** The whole-set rules, in the task book's order. */
function ruleCodes([c, ad, i0, fv0, cs0, fv1, cs1]: bigint[]) {
  return [
    ad + i0 > c && "book_value_negative",
    cs0 > fv0 && "classification_net_negative",
    cs1 > fv1 && "closing_net_negative",
  ].filter((code): code is string => code !== false);
}

/** The task book's measurement (D1256 ③) and claims (④). */
function figures([c, ad, i0, fv0, cs0, fv1, cs1]: bigint[]) {
  const bv = c - ad - i0;
  const nrv0 = fv0 - cs0;
  const l0 = max(bv - nrv0, 0n);
  const ca0 = min(bv, nrv0);
  const nrv1 = fv1 - cs1;
  const d1 = nrv1 - ca0;
  const l1 = d1 < 0n ? -d1 : 0n;
  const r = d1 > 0n ? min(d1, l0) : 0n;
  const u = d1 > 0n ? d1 - r : 0n;
  const ca1 = d1 < 0n ? nrv1 : ca0 + r;
  const remeasurement =
    d1 < 0n ? "impairment" : d1 === 0n ? "none" : u > 0n ? "capped" : "reversal";
  const shown = [bv, nrv0, l0, ca0, nrv1, l1, r, u, ca1, l0 + l1 - r].map(twoPlaces);
  const keys = [
    "bookValue",
    "classificationNet",
    "classificationImpairment",
    "carryingAmountAfterClassification",
    "closingNet",
    "closingImpairment",
    "reversal",
    "unrecognisedIncrease",
    "closingCarryingAmount",
    "impairmentAllowance",
  ];
  const named = Object.fromEntries(keys.map((key, index) => [key, shown[index]]));
  const claims = { classification: l0 > 0n ? "impaired" : "none", remeasurement };
  return { status: "calculated", ...named, claims };
}

function oracle(input: HeldForSaleInput) {
  const units = Object.values(input).map(cents);
  const codes = ruleCodes(units);
  if (codes.length) return { status: "invalid", issues: codes.map((code) => ({ path: [], code })) };
  return figures(units);
}

const next = seededGenerator(64);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const results = inputs.map((input) => [input, calculateHeldForSale(input)] as const);
const calculated = results.flatMap(([input, result]) =>
  result.status === "calculated" ? [[input, result] as const] : [],
);
const where = (input: HeldForSaleInput) => `input ${JSON.stringify(input)}`;

describe("FA-33 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's rule codes in order, or its figures and claims, keys in order", () => {
    for (const [input, result] of results) {
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("the draw reaches every whole-set rule alone and in combination, and mostly calculates", () => {
    const seen = new Set(results.map(([, r]) => (r.status === "invalid" ? r.issues.length : 0)));
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
    expect(calculated.length).toBeGreaterThan(RUNS * 0.6);
  });

  it("each result: CA1 = CA0 − L1 + R, R ≤ L0, U ≥ 0 and net = BV − CA1 = L0 + L1 − R", () => {
    for (const [input, f] of calculated) {
      const [bv, l0, ca0, l1, r, u, ca1, net] = [
        f.bookValue,
        f.classificationImpairment,
        f.carryingAmountAfterClassification,
        f.closingImpairment,
        f.reversal,
        f.unrecognisedIncrease,
        f.closingCarryingAmount,
        f.impairmentAllowance,
      ].map(cents);
      const facts = [ca1 === ca0 - l1 + r, r <= l0, u >= 0n, net === bv - ca1, net === l0 + l1 - r];
      expect(facts, where(input)).toEqual([true, true, true, true, true]);
      expect(ca1 <= bv && net >= 0n, where(input)).toBe(true);
    }
  });

  it("each result: no write-down and reversal together, every shown figure within [0, M]", () => {
    for (const [input, f] of calculated) {
      const { claims: _, status: __, ...shown } = f;
      const amounts = Object.values(shown).map(cents);
      expect(
        amounts.every((amount) => amount >= 0n && amount <= MAX),
        where(input),
      ).toBe(true);
      expect(cents(f.closingImpairment) > 0n && cents(f.reversal) > 0n, where(input)).toBe(false);
    }
  });

  it("all seven reachable branches occur; (none, reversal) never does", () => {
    const branches = new Set(calculated.map(([input]) => branchOf(input)));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
    expect(branches.has("none reversal")).toBe(false);
  });

  it("without a write-down at classification any increase is wholly unrecognised", () => {
    for (const [input, f] of calculated) {
      if (f.claims.classification !== "none") continue;
      expect([f.reversal, f.claims.remeasurement === "reversal"], where(input)).toEqual([
        "0.00",
        false,
      ]);
    }
  });
});
