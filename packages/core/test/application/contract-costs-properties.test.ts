// FAMA-96 (D1361): over 4,000 seeded random inputs (seed 96: often an end of a range, at times
// T = 12 or 13, m = 0, m = T or m = T + 1, R = E, an amount of 0 or a few cents) the page's result
// equals an independent oracle written from the task book's formulas as exact fractions of a
// cent, each shown figure rounded once half away from zero, or the whole-set rule. Exactly,
// incurred = expensed + asset in whole cents, carrying = asset − amortised, impairment =
// max(0, total − max(0, R − E)) and after = total − impairment; the shown figures keep these
// within 0.01; the claims agree with the shown figures; every figure is at most 13 characters
// grouped. All eight claim combinations and the rule occur. Nothing rounds by floating point.
import {
  type ContractCostsFigures,
  type ContractCostsInput,
  calculateContractCosts as calculate,
} from "@erp/core/contracts/contract-costs";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
/** An exact amount: numerator ÷ denominator cents, the denominator positive. */
type Fraction = readonly [bigint, bigint];
const RUNS = 4_000;
const MAX_CENTS = 999_999_999n;
const MAX_MONTHS = 120n;
const WIDTH = 13;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const edgeOr = (next: Next, low: bigint, high: bigint) => {
  const roll = next(8n);
  return roll === 0n ? low : roll === 1n ? high : inRange(next, low, high);
};
const whole = (value: bigint): Fraction => [value, 1n];
const plus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d + c * b, b * d];
const minus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d - c * b, b * d];
const compare = ([a, b]: Fraction, [c, d]: Fraction) => a * d - c * b;
const larger = (a: Fraction, b: Fraction) => (compare(a, b) >= 0n ? a : b);
const ZERO = whole(0n);
/** Whole cents, half away from zero. */
function rounded([n, d]: Fraction) {
  const size = (2n * (n < 0n ? -n : n) + d) / (2n * d);
  return n < 0n ? -size : size;
}
const shown = (amount: Fraction) => {
  const cents = rounded(amount);
  return cents < 0n ? `-${twoPlaces(-cents)}` : twoPlaces(cents);
};
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const cents = (text: string) => BigInt(text.replace(".", ""));
const near = (left: bigint, right: bigint) => (left > right ? left - right : right - left);

function randomAmount(next: Next) {
  const roll = next(6n);
  if (roll === 0n) return 0n;
  if (roll === 1n) return MAX_CENTS;
  return roll === 2n ? inRange(next, 1n, 9n) : inRange(next, 0n, MAX_CENTS);
}

function randomMonths(next: Next): [bigint, bigint] {
  const roll = next(6n);
  const period = roll === 0n ? 12n : roll === 1n ? 13n : edgeOr(next, 1n, MAX_MONTHS);
  const pick = next(6n);
  if (pick === 0n) return [period, 0n];
  if (pick === 1n) return [period, period];
  if (pick === 2n) return [period, period < MAX_MONTHS ? period + 1n : period];
  return [period, pick === 3n ? inRange(next, 0n, MAX_MONTHS) : inRange(next, 0n, period)];
}

function randomInput(next: Next): ContractCostsInput {
  const [period, elapsed] = randomMonths(next);
  const consideration = randomAmount(next);
  const costsToCome = next(5n) === 0n ? consideration : randomAmount(next);
  return {
    incrementalCost: twoPlaces(randomAmount(next)),
    otherAcquisitionCost: twoPlaces(randomAmount(next)),
    qualifyingFulfilmentCost: twoPlaces(randomAmount(next)),
    otherFulfilmentCost: twoPlaces(randomAmount(next)),
    amortisationMonths: String(period),
    elapsedMonths: String(elapsed),
    remainingConsideration: twoPlaces(consideration),
    costsToCome: twoPlaces(costsToCome),
  };
}

/** One column of table 1 from the task book's formulas, exact. */
function exactColumn(incurred: bigint, asset: bigint, period: bigint, elapsed: bigint) {
  return {
    incurred: whole(incurred),
    expensed: whole(incurred - asset),
    asset: whole(asset),
    monthly: [asset, period] as Fraction,
    amortised: [asset * elapsed, period] as Fraction,
    carrying: [asset * (period - elapsed), period] as Fraction,
  };
}
type ExactColumn = ReturnType<typeof exactColumn>;

/** Table 2 from both carrying amounts, exact, and the impairment claim. */
function exactTest(total: Fraction, consideration: bigint, costsToCome: bigint) {
  const difference = whole(consideration - costsToCome);
  const loss = larger(ZERO, minus(total, larger(ZERO, difference)));
  const tested = compare(loss, ZERO) === 0n ? "none" : compare(loss, total) ? "partial" : "full";
  const impairment = compare(total, ZERO) === 0n ? "nothingToTest" : tested;
  return { total, difference, loss, after: minus(total, loss), impairment };
}

/** The task book's figures in cents and its claims, written apart from the calculation. */
function oracle(input: ContractCostsInput) {
  const [period, elapsed] = [BigInt(input.amortisationMonths), BigInt(input.elapsedMonths)];
  if (elapsed > period) {
    const issues = [{ path: [], code: "elapsed_exceeds_period" }];
    return { columns: [], result: { status: "invalid", issues } };
  }
  const applied = period <= 12n;
  const [a1, a2] = [cents(input.incrementalCost), cents(input.otherAcquisitionCost)];
  const [p1, p2] = [cents(input.qualifyingFulfilmentCost), cents(input.otherFulfilmentCost)];
  const obtain = exactColumn(a1 + a2, applied ? 0n : a1, period, elapsed);
  const fulfil = exactColumn(p1 + p2, p1, period, elapsed);
  const [r, e] = [cents(input.remainingConsideration), cents(input.costsToCome)];
  const test = exactTest(plus(obtain.carrying, fulfil.carrying), r, e);
  const result = {
    status: "calculated",
    costsIncurredToObtain: shown(obtain.incurred),
    costsIncurredToFulfil: shown(fulfil.incurred),
    expensedToObtain: shown(obtain.expensed),
    expensedToFulfil: shown(fulfil.expensed),
    assetToObtain: shown(obtain.asset),
    assetToFulfil: shown(fulfil.asset),
    monthlyToObtain: shown(obtain.monthly),
    monthlyToFulfil: shown(fulfil.monthly),
    amortisedToObtain: shown(obtain.amortised),
    amortisedToFulfil: shown(fulfil.amortised),
    carryingToObtain: shown(obtain.carrying),
    carryingToFulfil: shown(fulfil.carrying),
    carryingTotal: shown(test.total),
    considerationLeft: shown(whole(r)),
    costsToComeShown: shown(whole(e)),
    difference: shown(test.difference),
    impairmentLoss: shown(test.loss),
    carryingAfter: shown(test.after),
    claims: { expedient: applied ? "applied" : "capitalised", impairment: test.impairment },
  };
  return { columns: [obtain, fulfil], result };
}

/** A column's exact identities: incurred = expensed + asset in whole cents, asset − amortised. */
function checkColumn(column: ExactColumn) {
  expect(compare(plus(column.expensed, column.asset), column.incurred)).toBe(0n);
  expect(column.incurred[1]).toBe(1n);
  expect(compare(minus(column.asset, column.amortised), column.carrying)).toBe(0n);
}

/** The shown figures keep the identities, exactly or within 0.01. */
function checkShown(result: ContractCostsFigures) {
  const c = (key: Exclude<keyof ContractCostsFigures, "status" | "claims">) => cents(result[key]);
  for (const side of ["Obtain", "Fulfil"] as const) {
    expect(c(`expensedTo${side}`) + c(`assetTo${side}`)).toBe(c(`costsIncurredTo${side}`));
    const left = c(`assetTo${side}`) - c(`amortisedTo${side}`);
    expect(near(left, c(`carryingTo${side}`))).toBeLessThanOrEqual(1n);
  }
  const total = c("carryingTotal");
  expect(near(c("carryingToObtain") + c("carryingToFulfil"), total)).toBeLessThanOrEqual(1n);
  expect(c("difference")).toBe(c("considerationLeft") - c("costsToComeShown"));
  const floor = c("difference") > 0n ? c("difference") : 0n;
  const loss = total > floor ? total - floor : 0n;
  expect(near(c("impairmentLoss"), loss)).toBeLessThanOrEqual(1n);
  expect(near(total - c("impairmentLoss"), c("carryingAfter"))).toBeLessThanOrEqual(1n);
}

/** Each claim agrees with the shown figures it names. */
function checkClaims(result: ContractCostsFigures, input: ContractCostsInput) {
  const { expedient, impairment } = result.claims;
  expect(expedient === "applied").toBe(BigInt(input.amortisationMonths) <= 12n);
  if (expedient === "applied") expect(result.assetToObtain).toBe("0.00");
  else expect(result.assetToObtain).toBe(input.incrementalCost);
  const { carryingTotal: total, impairmentLoss: loss, carryingAfter: after } = result;
  const zero = "0.00";
  if (impairment === "nothingToTest") expect([total, loss, after]).toEqual([zero, zero, zero]);
  if (impairment === "none") expect([loss, after]).toEqual(["0.00", total]);
  if (impairment === "full") expect([loss, after]).toEqual([total, "0.00"]);
  if (impairment === "partial") {
    expect(cents(result.difference)).toBeGreaterThan(0n);
    expect(after).toBe(result.difference);
  }
}

describe("FA-47 properties (seed 96, 4,000 inputs)", () => {
  const next = seededGenerator(96);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input), oracle(input)] as const);

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: the figures and claims, or the rule", () => {
    for (const [input, result, { result: expected }] of results)
      expect(result, JSON.stringify(input)).toEqual(expected);
  });

  it("incurred = expensed + asset and carrying = asset − amortised exactly", () => {
    for (const [, , { columns }] of results) for (const column of columns) checkColumn(column);
  });

  it("the shown figures keep the identities and agree with the claims", () => {
    for (const [input, result] of results) {
      if (result.status !== "calculated") continue;
      checkShown(result);
      checkClaims(result, input);
    }
  });

  it("every figure is at most 13 characters grouped", () => {
    for (const [, result] of results) {
      if (result.status !== "calculated") continue;
      const { status: _, claims: __, ...figures } = result;
      for (const value of Object.values(figures))
        expect(grouped(value).length, value).toBeLessThanOrEqual(WIDTH);
    }
  });

  it("all eight claim combinations and the rule occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.expedient}/${result.claims.impairment}`
          : result.status === "invalid"
            ? result.issues[0]?.code
            : result.status,
      ),
    );
    const combinations = ["applied", "capitalised"].flatMap((expedient) =>
      ["nothingToTest", "none", "partial", "full"].map((test) => `${expedient}/${test}`),
    );
    expect([...seen].sort()).toEqual([...combinations, "elapsed_exceeds_period"].sort());
  });
});

describe("FA-47 exact arithmetic", () => {
  it("whole units only: no toFixed, parseFloat, Math, Number( or ** in the calculation", () => {
    const source = ["", "-calc", "-claims", "-claim-text", "-fields", "-schema"]
      .map((part) => `contract-costs${part}.ts`)
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\.|Number\(|(?<!\/)\*\*/u);
  });
});
