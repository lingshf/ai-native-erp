// FAMA-97 (D1362) AC 1 and 3: over 4,000 seeded random inputs (seed 97, drawn as the PO's
// recompute script draws them: lives 1 to 20 with equal lives about one time in twelve, cash flows
// over three to eight digits, the rate up to 20% seven times in ten) the page's result agrees with
// an oracle written from the task book's formulas, independent of the calculation's code: the
// annuity factor as the sum of the discount factors Σ (1 + r)^−t, NPV = C × f(n) − I,
// EA = NPV ÷ f(n), the common period the first multiple of nA that nB divides, and each project
// over it worth EA × f(L). Every value is rounded once, half away from zero, and zero never shows
// a minus sign; the claims are judged on exact fractions and every figure fits the task book's
// widths (宽度). The claims module is also checked directly where values tie or differ only
// beyond any display.
import {
  calculateUnequalLifeProjects as calculate,
  type UnequalLifeProjectsInput,
  type UnequalLifeProjectsProjectFigures,
} from "@erp/core/contracts/unequal-life-projects";
import { describe, expect, it } from "vitest";
import { unequalLifeProjectsClaims } from "../../src/contracts/unequal-life-projects-claims.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";
import { grouped } from "../support/unequal-life-projects.ts";

type Next = (bound: bigint) => bigint;
type Fraction = readonly [bigint, bigint];
const RUNS = 4_000;
const MONEY_MAX = 999_999_999n;
const D = 10_000n;

const atMost = (value: bigint, max: bigint) => (value > max ? max : value);
/** A whole number from `low` to `high`. */
const between = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** One random input in its units (cents, years, 0.01%), as the script draws it. */
function draw(next: Next) {
  const lifeA = between(next, 1n, 20n);
  const lifeB = next(100n) < 8n ? lifeA : between(next, 1n, 20n);
  const base = 10n ** between(next, 3n, 8n);
  const cashA = between(next, 1n, base);
  return {
    investmentA: between(next, 1n, atMost(cashA * between(next, 1n, 8n), MONEY_MAX)),
    cashA,
    lifeA,
    investmentB: between(next, 1n, atMost(cashA * between(next, 1n, 12n), MONEY_MAX)),
    cashB: between(next, 1n, atMost(base, MONEY_MAX)),
    lifeB,
    rate: next(10n) < 3n ? between(next, 100n, 5_000n) : between(next, 100n, 2_000n),
  };
}
type Drawn = ReturnType<typeof draw>;
/** A drawn input as text for failure messages; JSON cannot write a bigint. */
const described = (v: Drawn) =>
  JSON.stringify(v, (_, value) => (typeof value === "bigint" ? String(value) : value));

const asInput = (v: Drawn): UnequalLifeProjectsInput => ({
  investmentA: twoPlaces(v.investmentA),
  annualCashFlowA: twoPlaces(v.cashA),
  lifeA: String(v.lifeA),
  investmentB: twoPlaces(v.investmentB),
  annualCashFlowB: twoPlaces(v.cashB),
  lifeB: String(v.lifeB),
  discountRate: twoPlaces(v.rate),
});

/** f(n) = Σ_{t=1..n} (D ÷ (D + k))^t over (D + k)^n, by S(n) = (D + k) × S(n − 1) + Dⁿ. */
function factorOf(rate: bigint, life: bigint): Fraction {
  let numerator = 0n;
  let power = 1n;
  for (let t = 1n; t <= life; t += 1n) {
    power *= D;
    numerator = numerator * (D + rate) + power;
  }
  return [numerator, (D + rate) ** life];
}

function commonLifeOf(a: bigint, b: bigint) {
  let life = a;
  while (life % b !== 0n) life += a;
  return life;
}

/** One project's exact values in cents: NPV, EA and the value over the common period. */
function projectOf(cash: bigint, investment: bigint, life: bigint, rate: bigint, common: bigint) {
  const [fn, fd] = factorOf(rate, life);
  const npv: Fraction = [cash * fn - investment * fd, fd];
  const ea: Fraction = [npv[0] * fd, npv[1] * fn];
  const [ln, ld] = factorOf(rate, common);
  return { factor: [fn, fd] as Fraction, npv, ea, chain: [ea[0] * ln, ea[1] * ld] as Fraction };
}
type Project = ReturnType<typeof projectOf>;

const sign = (value: bigint) => (value > 0n ? 1 : value < 0n ? -1 : 0);
const compare = ([a, b]: Fraction, [c, d]: Fraction) => sign(a * d - c * b);
/** Half away from zero to whole units; the denominator is positive. */
function rounded([n, d]: Fraction) {
  const size = ((n < 0n ? -n : n) * 2n + d) / (2n * d);
  return n < 0n ? -size : size;
}
/** A shown value's whole units of its last place, after checking its form. */
function unitsOf(shown: string, places: number) {
  expect(shown).toMatch(new RegExp(`^-?\\d+\\.\\d{${places}}$`, "u"));
  expect(shown).not.toMatch(/^-0\.0+$/u);
  return BigInt(shown.replace(".", ""));
}

type Shown = UnequalLifeProjectsProjectFigures;
/** One column agrees with its exact values, each figure within the task book's 15 characters. */
function expectColumn(shown: Shown, exact: Project, times: bigint, at: string) {
  const factor: Fraction = [exact.factor[0] * D, exact.factor[1]];
  expect(unitsOf(shown.annuityFactor, 4), `factor ${at}`).toBe(rounded(factor));
  expect(unitsOf(shown.netPresentValue, 2), `npv ${at}`).toBe(rounded(exact.npv));
  expect(unitsOf(shown.equivalentAnnuity, 2), `ea ${at}`).toBe(rounded(exact.ea));
  expect(unitsOf(shown.commonPeriodValue, 2), `chain ${at}`).toBe(rounded(exact.chain));
  expect(shown.timesInvested, at).toBe(String(times));
  for (const value of Object.values(shown))
    expect(grouped(value).length, at).toBeLessThanOrEqual(15);
}

/** The claims judged on the exact values. */
function claimsOf(a: Project, b: Project) {
  const annuities = compare(a.ea, b.ea);
  const choice =
    a.npv[0] < 0n && b.npv[0] < 0n
      ? "neither"
      : annuities > 0
        ? "projectA"
        : annuities < 0
          ? "projectB"
          : "tie";
  return { choice, naive: compare(a.npv, b.npv) === annuities ? "agrees" : "misleads" };
}

describe("MA-45 properties", () => {
  const next = seededGenerator(97);
  const cases = Array.from({ length: RUNS }, () => draw(next));
  const seen = new Set<string>();

  it("agrees with the oracle on every random input", () => {
    for (const v of cases) {
      const result = calculate(asInput(v));
      const at = described(v);
      if (v.lifeA === v.lifeB) {
        expect(result, at).toEqual({
          status: "invalid",
          issues: [{ path: [], code: "same_life" }],
        });
        seen.add("rule");
        continue;
      }
      if (result.status !== "calculated") throw new Error(at);
      const common = commonLifeOf(v.lifeA, v.lifeB);
      expect(result.commonLife, at).toBe(String(common));
      const a = projectOf(v.cashA, v.investmentA, v.lifeA, v.rate, common);
      const b = projectOf(v.cashB, v.investmentB, v.lifeB, v.rate, common);
      expectColumn(result.projectA, a, common / v.lifeA, at);
      expectColumn(result.projectB, b, common / v.lifeB, at);
      expect(result.claims, at).toEqual(claimsOf(a, b));
      seen.add(`${result.claims.choice} ${result.claims.naive}`);
    }
  });

  it("reaches the rule and every choice but a tie, with and without the naive ranking", () => {
    const choices = ["neither", "projectA", "projectB"];
    const pairs = choices.flatMap((choice) => [`${choice} agrees`, `${choice} misleads`]);
    expect([...seen]).toEqual(expect.arrayContaining([...pairs, "rule"]));
  });
});

describe("MA-45 claims on exact values", () => {
  const basis = (npv: bigint, ea: bigint, npvBelow = 1n, eaBelow = 1n) => ({
    netPresentValue: { numerator: npv, denominator: npvBelow },
    equivalentAnnuity: { numerator: ea, denominator: eaBelow },
  });

  it.each([
    ["both exactly zero", basis(0n, 0n), basis(0n, 0n), "tie", "agrees"],
    ["equal annuities, unequal values", basis(5n, 2n), basis(7n, 2n), "tie", "misleads"],
    ["A exactly zero, B below zero", basis(0n, 0n), basis(-1n, -1n), "projectA", "agrees"],
    ["both below zero, ranked alike", basis(-3n, -2n), basis(-1n, -1n), "neither", "agrees"],
    ["both below zero, ranked apart", basis(-3n, -1n), basis(-1n, -2n), "neither", "misleads"],
    [
      "A below zero beyond display",
      basis(-1n, -1n, 1000n, 3000n),
      basis(1n, 1n),
      "projectB",
      "agrees",
    ],
    ["higher value, lower annuity", basis(9n, 1n), basis(8n, 2n), "projectB", "misleads"],
    [
      "annuities apart only beyond any display",
      basis(1n, 1n, 1n, 3n),
      basis(0n, 333_333_333n, 1n, 1_000_000_000n),
      "projectA",
      "agrees",
    ],
  ] as const)("%s", (_, a, b, choice, naive) => {
    expect(unequalLifeProjectsClaims(a, b)).toEqual({ choice, naive });
  });
});
