// FAMA-65 (D1258) AC 1 and 4: over two seeded draws the page's result equals an independent
// oracle written from the task book's formulas with exact fractions — the whole-set rule, else
// every shown figure and the three claims. Draw 65 is wide, a quarter built so EBIT = EBIT*; draw
// 651 is small, where shown ties are common. On every calculated result the “计算” identities
// hold exactly: EBIT* > a_B ≥ a_A; DFL_B > DFL_A when both are defined; EBIT against EBIT* orders
// the two EPS; at EBIT* both EPS equal EPS*; with no preferred dividend EBIT* ignores the tax rate.
// The fifteen unreachable branches never occur (reachability itself has fixed witnesses).
import { calculateFinancialLeverage, type FinancialLeverageInput } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../support/financial-leverage.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 10_000;
const MAX = 99_999_999_999n;
const RATE_MAX = 9_999n;

/** An exact fraction [numerator, denominator], the denominator positive. */
type Q = readonly [bigint, bigint];
const q = (n: bigint, d = 1n): Q => (d < 0n ? [-n, -d] : [n, d]);
const add = ([a, b]: Q, [c, d]: Q) => q(a * d + c * b, b * d);
const sub = (x: Q, [c, d]: Q) => add(x, [-c, d]);
const mul = ([a, b]: Q, [c, d]: Q) => q(a * c, b * d);
const div = ([a, b]: Q, [c, d]: Q) => q(a * d, b * c);
const cmp = ([a, b]: Q, [c, d]: Q) => Math.sign(Number(a * d - c * b));
const abs = (n: bigint) => (n < 0n ? -n : n);

/** Rounded half away from zero to `places`, as the page shows it. */
function shown([n, d]: Q, places: number) {
  const scaled = abs(n) * 10n ** BigInt(places);
  const units = (2n * scaled + d) / (2n * d);
  const digits = String(units).padStart(places + 1, "0");
  const whole = digits.slice(0, digits.length - places);
  const sign = n < 0n && units > 0n ? "-" : "";
  return places ? `${sign}${whole}.${digits.slice(-places)}` : `${sign}${whole}`;
}
const yuan = (cents: Q) => shown(div(cents, q(100n)), 2);

interface Units {
  readonly m: bigint;
  readonly f: bigint;
  readonly i: bigint;
  readonly pd: bigint;
  readonly t: bigint;
  readonly n: bigint;
  readonly dn: bigint;
  readonly di: bigint;
}

/** The task book's “计算” section, in cents and yuan per share, every value exact. */
function exact({ m, f, i, pd, t, n, dn, di }: Units) {
  const ebit = q(m - f);
  const u = q(10_000n - t, 10_000n);
  const plan = (interest: bigint, shares: bigint) => {
    const charges = add(q(interest), div(q(pd), u));
    const eps = div(sub(mul(sub(ebit, q(interest)), u), q(pd)), q(100n * shares));
    const rest = sub(ebit, charges);
    const defined = cmp(rest, q(0n)) > 0;
    return { interest, shares, charges, eps, rest, defined };
  };
  const indifferenceEbit = add(add(q(i), div(q(pd), u)), q(di * (n + dn), dn));
  return {
    ebit,
    equity: plan(i, n + dn),
    debt: plan(i + di, n),
    indifferenceEbit,
    indifferenceEps: div(mul(q(di), u), q(100n * dn)),
  };
}
type Exact = ReturnType<typeof exact>;

/** D1258 ④: choice on exact values; the shown tie only when the choice is not indifferent. */
function claimsOf({ ebit, equity, debt, indifferenceEbit }: Exact) {
  const order = cmp(ebit, indifferenceEbit);
  const choice = order > 0 ? "debt" : order < 0 ? "equity" : "indifferent";
  const leverageDefined = debt.defined ? "both" : equity.defined ? "equityOnly" : "neither";
  const ebitTie = yuan(ebit) === yuan(indifferenceEbit);
  const epsTie = shown(equity.eps, 4) === shown(debt.eps, 4);
  const shownTie = choice === "indifferent" ? "none" : ebitTie ? "ebit" : epsTie ? "eps" : "none";
  return { choice, leverageDefined, shownTie };
}

function oracle(units: Units) {
  if (units.m <= units.f)
    return { status: "invalid", issues: [{ path: [], code: "ebit_not_positive" }] };
  const figures = exact(units);
  const plan = ({ interest, shares, eps, rest, defined }: Exact["equity"]) => ({
    interest: yuan(q(interest)),
    shares: String(shares),
    eps: shown(eps, 4),
    financialLeverage: defined ? shown(div(figures.ebit, rest), 2) : null,
    totalLeverage: defined ? shown(div(q(units.m), rest), 2) : null,
  });
  return {
    status: "calculated",
    ebit: yuan(figures.ebit),
    operatingLeverage: shown(div(q(units.m), figures.ebit), 2),
    indifferenceEbit: yuan(figures.indifferenceEbit),
    indifferenceEps: shown(figures.indifferenceEps, 4),
    equityPlan: plan(figures.equity),
    debtPlan: plan(figures.debt),
    claims: claimsOf(figures),
  };
}

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const below = (next: Next, low: bigint, high: bigint) => 10n ** inRange(next, low, high) - 1n;
const pick = (next: Next, values: bigint[]) => values[Number(next(BigInt(values.length)))] ?? 0n;
const rate = (next: Next) => pick(next, [0n, 2_500n, inRange(next, 0n, RATE_MAX)]);

/** EBIT set to a whole-cent EBIT* (no tax, no preferred dividend), or undefined if too large. */
function onIndifference(next: Next, units: Units, perShare: bigint): Units | undefined {
  const di = units.dn * inRange(next, 1n, perShare);
  const indifference = units.i + (di * (units.n + units.dn)) / units.dn;
  if (indifference > MAX || di > MAX) return undefined;
  const m = inRange(next, indifference, MAX);
  return { ...units, t: 0n, pd: 0n, di, m, f: m - indifference };
}

/** Draw 65: amounts across every magnitude; F ≥ M now and then breaks the whole-set rule. */
function wide(next: Next, index: number): Units {
  const m = inRange(next, 1n, MAX);
  const units = {
    n: inRange(next, 1n, below(next, 1n, 10n)),
    dn: inRange(next, 1n, below(next, 1n, 10n)),
    t: rate(next),
    pd: pick(next, [0n, inRange(next, 0n, below(next, 2n, 11n))]),
    i: inRange(next, 0n, below(next, 2n, 11n)),
    di: inRange(next, 1n, below(next, 2n, 11n)),
    m,
    f: next(20n) === 0n ? inRange(next, m, MAX) : inRange(next, 0n, m - 1n),
  };
  return (index % 4 === 0 && onIndifference(next, units, 50n)) || units;
}

/** Draw 651: small amounts, where the shown EBIT, EBIT* or EPS often tie. */
function small(next: Next, index: number): Units {
  const m = inRange(next, 1n, 10n ** inRange(next, 1n, 6n));
  const units = {
    m,
    f: inRange(next, 0n, m - 1n),
    i: pick(next, [0n, inRange(next, 0n, 10n ** inRange(next, 1n, 6n))]),
    pd: pick(next, [0n, inRange(next, 0n, 10n ** inRange(next, 1n, 4n))]),
    t: rate(next),
    n: inRange(next, 1n, below(next, 1n, 10n)),
    dn: inRange(next, 1n, below(next, 1n, 10n)),
    di: inRange(next, 1n, 10n ** inRange(next, 0n, 6n)),
  };
  return (index % 4 === 0 && onIndifference(next, units, 3n)) || units;
}

const inputOf = ({ m, f, i, pd, t, n, dn, di }: Units): FinancialLeverageInput => ({
  contributionMargin: twoPlaces(m),
  fixedOperatingCost: twoPlaces(f),
  existingInterest: twoPlaces(i),
  preferredDividend: twoPlaces(pd),
  taxRate: twoPlaces(t),
  existingShares: String(n),
  newShares: String(dn),
  newInterest: twoPlaces(di),
});

function drawn(seed: number, draw: (next: Next, index: number) => Units) {
  const next = seededGenerator(seed);
  return Array.from({ length: RUNS }, (_, index) => draw(next, index));
}

const draws = [
  ["65", drawn(65, wide)],
  ["651", drawn(651, small)],
] as const;
const where = (units: Units) => `input ${JSON.stringify(inputOf(units))}`;

describe.each(draws)("MA-27 properties over seeded draw %s", (_, unitsList) => {
  const calculated = unitsList.filter((units) => units.m > units.f);

  it("the draw mostly calculates and lands on EBIT* at times", () => {
    const onPoint = calculated.filter((units) => oracle(units).claims?.choice === "indifferent");
    expect(calculated.length).toBeGreaterThan(RUNS * 0.8);
    expect(onPoint.length).toBeGreaterThan(RUNS * 0.1);
  });

  it("each input: the oracle's rule code, or its figures and claims", () => {
    for (const units of unitsList)
      expect(calculateFinancialLeverage(inputOf(units)), where(units)).toEqual(oracle(units));
  });

  it("each result: EBIT* > a_B ≥ a_A, and DFL_B > DFL_A when both are defined", () => {
    for (const units of calculated) {
      const { equity, debt, ebit, indifferenceEbit } = exact(units);
      const facts = [
        cmp(indifferenceEbit, debt.charges) > 0,
        cmp(debt.charges, equity.charges) >= 0,
      ];
      expect(facts, where(units)).toEqual([true, true]);
      if (debt.defined)
        expect(cmp(div(ebit, debt.rest), div(ebit, equity.rest)), where(units)).toBe(1);
    }
  });

  it("each result: EBIT against EBIT* orders the EPS; at EBIT* both equal EPS*", () => {
    for (const units of calculated) {
      const { equity, debt, ebit, indifferenceEbit, indifferenceEps } = exact(units);
      const order = cmp(ebit, indifferenceEbit);
      expect(cmp(debt.eps, equity.eps), where(units)).toBe(order);
      if (order === 0)
        expect([cmp(equity.eps, indifferenceEps), cmp(debt.eps, indifferenceEps)]).toEqual([0, 0]);
    }
  });

  it("each result without a preferred dividend: EBIT* is the same at any tax rate", () => {
    for (const units of calculated.filter(({ pd }) => pd === 0n)) {
      const untaxed = exact({ ...units, t: 0n }).indifferenceEbit;
      expect(cmp(exact(units).indifferenceEbit, untaxed), where(units)).toBe(0);
    }
  });

  it("every branch drawn is one of the twelve reachable; the fifteen others never occur", () => {
    const branches = new Set(calculated.map((units) => branchOf(inputOf(units))));
    expect([...branches].filter((branch) => !everyBranch.includes(branch))).toEqual([]);
  });
});
