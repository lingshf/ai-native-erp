// FAMA-73 (D1299) AC 1: over 20,000 seeded random inputs (seed 73) the page's result equals an
// independent oracle written from the task book's formulas, rounding half a cent away from zero
// from the exact fractions. On every result: PVF = PV1 + PV2 + PV3, E = PVF + PVTV, Q = E − ND,
// |PVt| ≤ |Ft|, 0 ≤ PVTV ≤ TV ≤ 15,000 × F3, E within 2 cents of the exact entity value and PVF in
// [−1,999,999.98, 2,999,999.97]; grouped, every row is at most 17 characters. All four claim cells
// occur, because a quarter of the inputs set g = 0 and another quarter set ND = E. The rounding is
// the shared `roundedUnits`; case t1 shows PVTV is not recomputed from the rounded TV.
import { calculateEnterpriseValuation, type EnterpriseValuationInput } from "@erp/core/application";
import { ma32Contrasts as contrasts } from "@erp/core/textbook";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cellOf, everyCell, figuresOf, grouped } from "../support/enterprise-valuation.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const R = 10_000n;
const MAX_CASH_FLOW = 99_999_999n;
const MAX_NET_DEBT = 99_999_999_999n;

const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (units: bigint) =>
  `${units < 0n ? "-" : ""}${twoPlaces(units < 0n ? -units : units)}`;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const size = (value: bigint) => (value < 0n ? -value : value);

/** x ÷ d (d > 0) rounded half away from zero. Written apart from the code under test. */
const halfAway = (x: bigint, d: bigint) => (x < 0n ? -1n : 1n) * ((2n * size(x) + d) / (2n * d));

/** An amount of a random magnitude from 0.01 to `max` that often lands on either end. */
function amount(next: Next, max: bigint) {
  const roll = next(8n);
  if (roll < 2n) return roll === 0n ? 1n : max;
  const top = 10n ** inRange(next, 0n, 11n);
  return inRange(next, 1n, top < max ? top : max);
}
const signedAmount = (next: Next, max: bigint) =>
  next(8n) === 0n ? 0n : (next(2n) === 0n ? -1n : 1n) * amount(next, max);

function unitsOf(input: EnterpriseValuationInput) {
  const [fcf1, fcf2, fcf3, wacc, growthRate, netDebt] = [
    input.fcf1,
    input.fcf2,
    input.fcf3,
    input.wacc,
    input.growthRate,
    input.netDebt,
  ].map(cents) as [bigint, bigint, bigint, bigint, bigint, bigint];
  return { fcf1, fcf2, fcf3, wacc, growthRate, netDebt };
}

/** The task book's rows (D1299 计算) in cents, PVTV from the exact TV. */
function oracleCents(input: EnterpriseValuationInput) {
  const { fcf1, fcf2, fcf3, wacc, growthRate, netDebt } = unitsOf(input);
  const f = R + wacc;
  const spread = wacc - growthRate;
  const pv1 = halfAway(fcf1 * R, f);
  const pv2 = halfAway(fcf2 * R * R, f * f);
  const pv3 = halfAway(fcf3 * R * R * R, f * f * f);
  const pvtv = halfAway(fcf3 * (R + growthRate) * R * R * R, spread * f * f * f);
  const entity = pv1 + pv2 + pv3 + pvtv;
  const tv = halfAway(fcf3 * (R + growthRate), spread);
  return { pv1, pv2, pv3, pvf: pv1 + pv2 + pv3, tv, pvtv, entity, equity: entity - netDebt };
}

/** The task book's figures and claims (D1299 论断清单), keys in the result's order. */
function oracle(input: EnterpriseValuationInput) {
  const rows = oracleCents(input);
  return {
    status: "calculated",
    presentValue1: signed(rows.pv1),
    presentValue2: signed(rows.pv2),
    presentValue3: signed(rows.pv3),
    forecastPresentValue: signed(rows.pvf),
    terminalValue: signed(rows.tv),
    terminalPresentValue: signed(rows.pvtv),
    entityValue: signed(rows.entity),
    equityValue: signed(rows.equity),
    claims: {
      terminal: rows.pvtv > rows.pvf ? "dominant" : "notDominant",
      equity: rows.equity > 0n ? "positive" : "nonPositive",
    },
  };
}

function randomInput(next: Next): EnterpriseValuationInput {
  const roll = next(4n);
  const wacc = inRange(next, 1n, R);
  const ceiling = wacc - 1n < 5_000n ? wacc - 1n : 5_000n;
  const growthRate = next(4n) === 0n ? 0n : next(ceiling + 1n);
  const input = {
    fcf1: signed(signedAmount(next, MAX_CASH_FLOW)),
    fcf2: signed(signedAmount(next, MAX_CASH_FLOW)),
    fcf3: twoPlaces(amount(next, MAX_CASH_FLOW)),
    wacc: twoPlaces(wacc),
    growthRate: twoPlaces(growthRate),
    netDebt: signed(signedAmount(next, MAX_NET_DEBT)),
  };
  if (roll !== 1n) return input;
  const { entity } = oracleCents(input);
  return size(entity) <= MAX_NET_DEBT ? { ...input, netDebt: signed(entity) } : input;
}

const next = seededGenerator(73);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: EnterpriseValuationInput) => `input ${JSON.stringify(input)}`;

/** |E − exact E| ≤ 2 cents, the exact E = Σ Ft / (1 + w)^t + TV / (1 + w)³ as one fraction. */
function nearExactEntity(input: EnterpriseValuationInput, entity: bigint) {
  const { fcf1, fcf2, fcf3, wacc, growthRate } = unitsOf(input);
  const f = R + wacc;
  const spread = wacc - growthRate;
  const denominator = spread * f * f * f;
  const numerator =
    spread * (fcf1 * R * f * f + fcf2 * R * R * f + fcf3 * R * R * R) +
    fcf3 * (R + growthRate) * R * R * R;
  return size(entity * denominator - numerator) <= 2n * denominator;
}

describe("MA-32 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateEnterpriseValuation(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: the table adds up and every row stays within its bounds", () => {
    for (const input of inputs) {
      const figures = figuresOf(input);
      const { fcf1, fcf2, fcf3, netDebt } = unitsOf(input);
      const [pv1, pv2, pv3, pvf, tv, pvtv, entity, equity] = [
        figures.presentValue1,
        figures.presentValue2,
        figures.presentValue3,
        figures.forecastPresentValue,
        figures.terminalValue,
        figures.terminalPresentValue,
        figures.entityValue,
        figures.equityValue,
      ].map(cents) as [bigint, bigint, bigint, bigint, bigint, bigint, bigint, bigint];
      const facts = [
        pvf === pv1 + pv2 + pv3 && entity === pvf + pvtv && equity === entity - netDebt,
        size(pv1) <= size(fcf1) && size(pv2) <= size(fcf2) && pv3 <= fcf3,
        0n <= pvtv && pvtv <= tv && tv <= 15_000n * fcf3,
        -199_999_998n <= pvf && pvf <= 299_999_997n,
        nearExactEntity(input, entity),
      ];
      expect(facts, where(input)).toEqual([true, true, true, true, true]);
    }
  });

  it("each result: every grouped row is at most 17 characters", () => {
    for (const input of inputs) {
      const { status: _, claims: __, ...rows } = figuresOf(input);
      const widest = Math.max(...Object.values(rows).map((row) => grouped(row).length));
      expect(widest, where(input)).toBeLessThanOrEqual(17);
    }
  });

  it("all four claim cells occur", () => {
    const cells = new Set(inputs.map(cellOf));
    expect([...cells].sort()).toEqual([...everyCell].sort());
  });

  it("every row is rounded by the shared roundedUnits; no number arithmetic", () => {
    const source = readFileSync(
      new URL("../../src/contracts/enterprise-valuation-calc.ts", import.meta.url),
      "utf8",
    );
    expect(source).toContain('import { fixed, roundedUnits } from "./exact-decimal.ts";');
    expect(source.match(/roundedUnits\(/gu)).toHaveLength(3);
    expect(source).not.toMatch(/Math\.pow|toFixed/u);
    // t1: PVTV from the exact TV is 1.43; from the rounded 1.91 it would be 1.44.
    expect(figuresOf(contrasts.exactTerminal.inputs).terminalPresentValue).toBe("1.43");
  });
});
