// FAMA-75 (D1309) AC 1 and 3: over 3,000 seeded random inputs (seed 75) the page's figures and
// schedule equal an independent oracle written from the task book's formulas, rounding half a
// cent away from zero from the exact fractions. On every finance result: 0 ≤ N ≤ G, every
// interest ≥ 0, Σ interest = UF, the last row closes at U, N = FV; on every result PVp ≤ FV.
// All four claim cells occur. The claim boundaries are compared on exact fractions: PVp exactly
// 90% of FV (e) is met and one more cent of residual (e′) is not; n exactly 75% of L (d) is met.
// The rounding is the shared `roundedUnits`; nothing calls Math.pow or toFixed.
import { calculateLessorLease, type LessorLeaseInput } from "@erp/core/application";
import { lessorLeaseClaims } from "@erp/core/contracts/lessor-lease-claims";
import { fa38Contrasts as contrasts } from "@erp/core/textbook";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cellOf, cents, everyCell, figuresOf } from "../support/lessor-lease.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 3_000;
const R = 10_000n;
const MAX = 99_999_999_999n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
/** x ÷ d (x ≥ 0, d > 0) rounded half away from zero. Written apart from the code under test. */
const halfAway = (x: bigint, d: bigint) => (2n * x + d) / (2n * d);

/** An amount of a random magnitude from `low` to MAX that often lands on either end. */
function amount(next: Next, low: bigint) {
  const roll = next(8n);
  if (roll < 2n) return roll === 0n ? low : MAX;
  const top = 10n ** inRange(next, 0n, 11n);
  return inRange(next, low, top < MAX ? (top > low ? top : low) : MAX);
}

function randomInput(next: Next): LessorLeaseInput {
  const periods = inRange(next, 1n, next(4n) === 0n ? 60n : 12n);
  const usefulLife = next(4n) === 0n ? periods : inRange(next, periods, periods * 2n);
  return {
    rent: twoPlaces(amount(next, 1n)),
    periods: String(periods),
    ratePercent: twoPlaces(inRange(next, 0n, 2_000n)),
    unguaranteedResidual: twoPlaces(next(4n) === 0n ? 0n : amount(next, 0n)),
    usefulLife: String(usefulLife > 100n ? 100n : usefulLife),
  };
}

/** With j periods to go: the rents' and the whole value's numerators over (R + r)^j. */
function remaining(rent: bigint, rate: bigint, residual: bigint, j: bigint) {
  let rents = 0n;
  for (let k = 1n; k <= j; k++) rents += rent * R ** k * (R + rate) ** (j - k);
  return { rents, total: rents + residual * R ** j, denominator: (R + rate) ** j };
}

/** The task book's figures (D1309 计算) in cents, and the schedule's closing balances. */
function oracle(input: LessorLeaseInput) {
  const [rent, rate, residual] = [input.rent, input.ratePercent, input.unguaranteedResidual].map(
    cents,
  ) as [bigint, bigint, bigint];
  const [n, life] = [BigInt(input.periods), BigInt(input.usefulLife)];
  const whole = remaining(rent, rate, residual, n);
  const term = 4n * n >= 3n * life;
  const presentValue = 10n * whole.rents >= 9n * whole.total;
  const closings = Array.from({ length: Number(n) + 1 }, (_, j) => {
    const value = remaining(rent, rate, residual, BigInt(j));
    return halfAway(value.total, value.denominator);
  }).reverse();
  return {
    receipts: halfAway(whole.rents, whole.denominator),
    fair: halfAway(whole.total, whole.denominator),
    gross: n * rent + residual,
    finance: term || presentValue,
    claims: { term: term ? "met" : "notMet", presentValue: presentValue ? "met" : "notMet" },
    closings,
  };
}

const next = seededGenerator(75);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));

describe("FA-38 against an independent oracle (seed 75)", () => {
  it("every figure, claim and schedule row equals the oracle", () => {
    for (const input of inputs) {
      const want = oracle(input);
      const got = figuresOf(input);
      const label = JSON.stringify(input);
      expect([got.receiptsPresentValue, got.fairValue], label).toEqual(
        [want.receipts, want.fair].map(twoPlaces),
      );
      expect(got.claims, label).toEqual(want.claims);
      expect(got.classification, label).toBe(want.finance ? "finance" : "operating");
      const closings = got.schedule.map(({ closing }) => cents(closing));
      expect(closings, label).toEqual(want.finance ? want.closings.slice(1) : []);
    }
  });

  it("the invariants: 0 ≤ N ≤ G, interest ≥ 0, Σ interest = UF, last closing = U, PVp ≤ FV", () => {
    for (const input of inputs) {
      const got = figuresOf(input);
      const label = JSON.stringify(input);
      expect(cents(got.receiptsPresentValue) <= cents(got.fairValue), label).toBe(true);
      if (got.classification === "operating") continue;
      const [gross, net, unearned] = [
        got.grossInvestment,
        got.netInvestment,
        got.unearnedFinanceIncome,
      ].map((text) => cents(text ?? "")) as [bigint, bigint, bigint];
      const interests = got.schedule.map(({ interest }) => cents(interest));
      expect(0n <= net && net <= gross && gross - net === unearned, label).toBe(true);
      expect(
        interests.every((interest) => interest >= 0n),
        label,
      ).toBe(true);
      expect(
        interests.reduce((total, value) => total + value, 0n),
        label,
      ).toBe(unearned);
      expect(got.schedule.at(-1)?.closing, label).toBe(input.unguaranteedResidual);
      expect(got.netInvestment, label).toBe(got.fairValue);
    }
  });

  it("all four claim cells occur", () => {
    expect([...new Set(inputs.map(cellOf))].sort()).toEqual([...everyCell].sort());
  });

  it("every input passes the field rules and the whole-set rule", () => {
    const statuses = new Set(inputs.map((input) => calculateLessorLease(input).status));
    expect([...statuses]).toEqual(["calculated"]);
  });
});

describe("FA-38 claim boundaries on exact fractions", () => {
  const claims = (receiptsNumerator: bigint, fairValueNumerator: bigint) =>
    lessorLeaseClaims({ periods: 1n, usefulLife: 1n, receiptsNumerator, fairValueNumerator })
      .presentValue;

  it("e: PVp exactly 90% of FV is met; e′: one cent more residual is not", () => {
    const e = remaining(1_800_000n, 0n, 1_000_000n, 5n);
    expect(10n * e.rents).toBe(9n * e.total);
    expect(claims(e.rents, e.total)).toBe("met");
    const below = remaining(1_800_000n, 0n, 1_000_001n, 5n);
    expect(claims(below.rents, below.total)).toBe("notMet");
    expect(claims(9n, 10n)).toBe("met");
    expect(claims(9n * 10n ** 30n, 10n * 10n ** 30n + 1n)).toBe("notMet");
    expect([
      cellOf(contrasts.exactPresentValue.inputs),
      cellOf(contrasts.belowPresentValue.inputs),
    ]).toEqual(["notMet met", "notMet notMet"]);
  });

  it("d: n exactly 75% of L is met, one period more of life is not", () => {
    const term = (periods: bigint, usefulLife: bigint) =>
      lessorLeaseClaims({ periods, usefulLife, receiptsNumerator: 0n, fairValueNumerator: 1n })
        .term;
    expect([term(3n, 4n), term(3n, 5n), term(45n, 60n), term(44n, 59n)]).toEqual([
      "met",
      "notMet",
      "met",
      "notMet",
    ]);
    expect(cellOf(contrasts.exactTerm.inputs)).toBe("met met");
  });
});

describe("FA-38 exact arithmetic", () => {
  it("rounds with the shared roundedUnits; no Math.pow, no toFixed", () => {
    const source = ["lessor-lease-calc.ts", "lessor-lease-claims.ts", "lessor-lease-fields.ts"]
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).toContain("roundedUnits");
    expect(source).not.toMatch(/Math\.pow|toFixed|parseFloat/);
  });
});
