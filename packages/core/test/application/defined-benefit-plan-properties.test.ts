// FAMA-84 (D1326) AC 1 and 3: over 20,000 seeded random inputs (seed 84: often an end of a range,
// a balance just used up or a remeasurement forced to zero) the page's result equals an
// independent oracle written from the task book's formulas in whole cents (IC and II rounded half
// up, NI = IC − II, PL = SC + NI, EO = DBO0 + SC + IC − B, AGL = DBO1 − EO, EA = A0 + II + C − B,
// RA = A1 − EA, OCI = RA − AGL) — the figures and the claim, or the first whole-set rule broken
// (`benefits_exceed_balance` before `plan_surplus`). On every calculated result: NL1 = NL0 + PL −
// OCI − C; NL0, NL1 and NI are never negative; NI is within a cent of NL0 × r; every figure is at
// most 17 characters grouped. All three claim values and both rules occur. Nothing in the
// calculation rounds by floating point: no toFixed, parseFloat or Math.
import {
  calculateDefinedBenefitPlan as calculate,
  type DefinedBenefitPlanInput,
} from "@erp/core/contracts/defined-benefit-plan";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX = 99_999_999_999n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (value: bigint) => (value < 0n ? `-${twoPlaces(-value)}` : twoPlaces(value));
/** Half up to the cent: `balance` in cents times `rate` in hundredths of a percent. */
const interest = (balance: bigint, rate: bigint) => (balance * rate + 5_000n) / 10_000n;
/** "-2999999999.96" → "-2,999,999,999.96". */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** A value from `low` to `high` that often lands on either end or near the low one. */
function pick(next: Next, low: bigint, high: bigint) {
  const roll = next(20n);
  if (roll < 2n) return roll === 0n ? low : high;
  if (roll >= 11n) return inRange(next, low, high);
  const near = low + 10n ** inRange(next, 1n, 3n);
  return inRange(next, low, near < high ? near : high);
}

/** Up to every limit nine times in ten (often exactly), else anything legal: a rule may break. */
function within(next: Next, ...limits: bigint[]) {
  if (next(10n) === 0n) return pick(next, 0n, MAX);
  let top = MAX;
  for (const limit of limits) if (limit < top) top = limit;
  return next(4n) === 0n ? top : pick(next, 0n, top);
}

function randomInput(next: Next): DefinedBenefitPlanInput {
  const [dbo0, rate, sc, c] = [
    pick(next, 0n, MAX),
    pick(next, 0n, 10_000n),
    pick(next, 0n, MAX),
    pick(next, 0n, MAX),
  ];
  const a0 = within(next, dbo0);
  const eoBeforeBenefits = dbo0 + sc + interest(dbo0, rate);
  const eaBeforeBenefits = a0 + interest(a0, rate) + c;
  const b = within(next, eoBeforeBenefits, eaBeforeBenefits);
  const dbo1 = pick(next, 1n, MAX);
  // The closing assets that make RA equal AGL, so the remeasurement is none.
  const tie = eaBeforeBenefits + dbo1 - eoBeforeBenefits;
  const forced = next(10n) === 0n && tie >= 0n && tie <= dbo1 ? tie : undefined;
  return {
    openingObligation: twoPlaces(dbo0),
    openingAssets: twoPlaces(a0),
    discountRate: twoPlaces(rate),
    currentServiceCost: twoPlaces(sc),
    contributions: twoPlaces(c),
    benefitsPaid: twoPlaces(b),
    closingObligation: twoPlaces(dbo1),
    closingAssets: twoPlaces(forced ?? within(next, dbo1)),
  };
}

/** What the task book says the page shows for one input, from the oracle alone. */
function expected(input: DefinedBenefitPlanInput) {
  const at = (field: keyof DefinedBenefitPlanInput) => cents(input[field]);
  const [dbo0, a0, rate, sc] = [
    at("openingObligation"),
    at("openingAssets"),
    at("discountRate"),
    at("currentServiceCost"),
  ];
  const [c, b, dbo1, a1] = [
    at("contributions"),
    at("benefitsPaid"),
    at("closingObligation"),
    at("closingAssets"),
  ];
  const [ic, ii] = [interest(dbo0, rate), interest(a0, rate)];
  const [eo, ea] = [dbo0 + sc + ic - b, a0 + ii + c - b];
  const rule = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
  if (eo < 0n || ea < 0n) return rule("benefits_exceed_balance");
  if (a0 > dbo0 || a1 > dbo1) return rule("plan_surplus");
  const [agl, ra] = [dbo1 - eo, a1 - ea];
  const oci = ra - agl;
  return {
    status: "calculated",
    interestCost: twoPlaces(ic),
    interestIncome: twoPlaces(ii),
    netInterest: signed(ic - ii),
    profitOrLoss: signed(sc + ic - ii),
    expectedObligation: twoPlaces(eo),
    actuarialLoss: signed(agl),
    expectedAssets: twoPlaces(ea),
    returnExcludingInterest: signed(ra),
    otherComprehensiveIncome: signed(oci),
    openingNetLiability: signed(dbo0 - a0),
    closingNetLiability: signed(dbo1 - a1),
    claims: { remeasurement: oci < 0n ? "loss" : oci > 0n ? "gain" : "none" },
  };
}

describe("FA-41 properties (seed 84, 20,000 inputs)", () => {
  const next = seededGenerator(84);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);
  const calculated = results.flatMap(([input, result]) =>
    result.status === "calculated" ? [[input, result] as const] : [],
  );

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: the figures and claim, or the first rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("NL1 = NL0 + PL − OCI − C; NL0, NL1 and NI ≥ 0; NI within a cent of NL0 × r", () => {
    for (const [input, result] of calculated) {
      const label = JSON.stringify(input);
      const [nl0, nl1, ni] = [
        cents(result.openingNetLiability),
        cents(result.closingNetLiability),
        cents(result.netInterest),
      ];
      const pl = cents(result.profitOrLoss);
      const oci = cents(result.otherComprehensiveIncome);
      expect(nl1, label).toBe(nl0 + pl - oci - cents(input.contributions));
      expect(nl0 >= 0n && nl1 >= 0n && ni >= 0n, label).toBe(true);
      const gap = ni - interest(nl0, cents(input.discountRate));
      expect(gap >= -1n && gap <= 1n, label).toBe(true);
    }
  });

  it("every figure is at most 17 characters grouped", () => {
    for (const [, { status: _, claims: __, ...figures }] of calculated)
      for (const value of Object.values(figures))
        expect(grouped(value).length, value).toBeLessThanOrEqual(17);
  });

  it("all three claim values and both whole-set rules occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? result.claims.remeasurement
          : result.status === "invalid"
            ? result.issues[0]?.code
            : result.status,
      ),
    );
    expect([...seen].sort()).toEqual(
      ["benefits_exceed_balance", "gain", "loss", "none", "plan_surplus"].sort(),
    );
  });
});

describe("FA-41 exact arithmetic", () => {
  it("whole cents only: no toFixed, parseFloat or Math in the calculation", () => {
    const source = [
      "defined-benefit-plan-calc.ts",
      "defined-benefit-plan-claims.ts",
      "defined-benefit-plan-claim-text.ts",
      "defined-benefit-plan-fields.ts",
    ]
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\./);
  });
});
