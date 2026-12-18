// FAMA-70 (D1278) AC 1 and 3: over 20,000 seeded random inputs (seed 70) the page's result equals
// an independent oracle written from the task book's formulas — ΔA, ΔL and RE each rounded once
// half a cent away from zero, N = ΔA − ΔL and E = N − F − RE whole-cent sums — and on every
// result ΔA and ΔL follow the sign of ΔS with |ΔA| ≤ A0 and |ΔL| ≤ L0, ΔS, ΔA, ΔL and N lie
// within [−M, M], RE within [0, M] and E within [−2,999,999,999.96, M], so grouped they are at
// most 15, 14 and 17 characters (D1278 ⑤). The fourteen reachable branches all occur and the four
// unreachable never do; offsets follow only the sign of F + RE, and falling sales that need
// external funds always have N > 0 with |ΔL| > |ΔA| (D1288). A quarter of the inputs set F so
// that E is exactly zero, or `none` would be rare. The rounding is the shared `roundedUnits`,
// called exactly three times in the calculation (the suite shares a module graph per worker, so
// the core project cannot vi.mock it; the source and the half-cent cases show it).
import { calculateFundingNeedForecast, type FundingNeedForecastInput } from "@erp/core/application";
import { ma29Contrasts as contrasts } from "@erp/core/textbook";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { roundedUnits } from "../../src/contracts/exact-decimal.ts";
import { branchOf, everyBranch, figuresOf, grouped } from "../support/funding-need-forecast.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
type Field = keyof FundingNeedForecastInput;
const RUNS = 20_000;
const MAX = 99_999_999_999n;
const FLOOR = -299_999_999_996n;
const BASIS_POINTS = 10_000n;

const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (units: bigint) =>
  `${units < 0n ? "-" : ""}${twoPlaces(units < 0n ? -units : units)}`;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const size = (value: bigint) => (value < 0n ? -value : value);
const min = (a: bigint, b: bigint) => (a < b ? a : b);

/** A ratio in basis points that often lands on 0, 100% or a common ratio. */
function ratio(next: Next) {
  const common = [0n, BASIS_POINTS, 4_000n, 500n];
  const roll = next(8n);
  return roll < 4n ? (common[Number(roll)] ?? 0n) : next(BASIS_POINTS + 1n);
}

/** An amount of a random magnitude that often lands on 0 or M. */
function amount(next: Next) {
  const roll = next(8n);
  if (roll < 2n) return roll === 0n ? 0n : MAX;
  const top = 10n ** inRange(next, 0n, 11n);
  return next(min(top, MAX) + 1n);
}

/** Base and forecast sales within the whole-set rule, often unchanged or exactly doubled. */
function sales(next: Next) {
  const base = amount(next) || 1n;
  const ceiling = min(MAX, 2n * base);
  const roll = next(8n);
  const forecast = roll < 2n ? [base, ceiling][Number(roll)] : inRange(next, 1n, ceiling);
  return { baseSales: twoPlaces(base), forecastSales: twoPlaces(forecast ?? base) };
}

/** x ÷ d (d > 0) rounded half away from zero. Written apart from the code under test. */
function halfAway(x: bigint, d: bigint) {
  const quotient = size(x) / d;
  const rounded = 2n * (size(x) % d) >= d ? quotient + 1n : quotient;
  return x < 0n ? -rounded : rounded;
}

function unitsOf(input: FundingNeedForecastInput) {
  const entries = Object.entries(input).map(([field, text]) => [field, cents(text)]);
  return Object.fromEntries(entries) as Record<Field, bigint>;
}

/** The task book's rows (D1278 ③) in cents. */
function oracleCents(input: FundingNeedForecastInput) {
  const units = unitsOf(input);
  const salesChange = units.forecastSales - units.baseSales;
  const assets = halfAway(units.operatingAssets * salesChange, units.baseSales);
  const liabilities = halfAway(units.operatingLiabilities * salesChange, units.baseSales);
  const kept = units.forecastSales * units.netProfitMargin * (BASIS_POINTS - units.payoutRatio);
  const retained = halfAway(kept, BASIS_POINTS * BASIS_POINTS);
  const need = assets - liabilities;
  const external = need - units.financialAssets - retained;
  return { salesChange, assets, liabilities, need, retained, external };
}

const bySign = <T>(value: bigint, [positive, negative, zero]: readonly [T, T, T]) =>
  value > 0n ? positive : value < 0n ? negative : zero;

/** The task book's figures and claims (D1278 ④), keys in the result's order. */
function oracle(input: FundingNeedForecastInput) {
  const rows = oracleCents(input);
  return {
    status: "calculated",
    salesChange: signed(rows.salesChange),
    operatingAssetIncrease: signed(rows.assets),
    operatingLiabilityIncrease: signed(rows.liabilities),
    totalFinancingNeed: signed(rows.need),
    retainedEarningsIncrease: signed(rows.retained),
    externalFinancing: signed(rows.external),
    claims: {
      sales: bySign(rows.salesChange, ["increase", "decrease", "unchanged"] as const),
      financing: bySign(rows.external, ["need", "surplus", "none"] as const),
      offsets: unitsOf(input).financialAssets + rows.retained > 0n ? "present" : "absent",
    },
  };
}

/** The input with F chosen so that E is exactly zero, when that F is a legal amount. */
function exactlyCovered(input: FundingNeedForecastInput): FundingNeedForecastInput {
  const { need, retained } = oracleCents(input);
  const financialAssets = need - retained;
  if (financialAssets < 0n || financialAssets > MAX) return input;
  return { ...input, financialAssets: twoPlaces(financialAssets) };
}

function randomInput(next: Next): FundingNeedForecastInput {
  const input = {
    ...sales(next),
    operatingAssets: twoPlaces(amount(next)),
    operatingLiabilities: twoPlaces(amount(next)),
    netProfitMargin: twoPlaces(ratio(next)),
    payoutRatio: twoPlaces(ratio(next)),
    financialAssets: twoPlaces(amount(next)),
  };
  return next(4n) === 0n ? exactlyCovered(input) : input;
}

const next = seededGenerator(70);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: FundingNeedForecastInput) => `input ${JSON.stringify(input)}`;
const within = (value: bigint, low: bigint, high: bigint) => value >= low && value <= high;
const shownRows = [
  "salesChange",
  "operatingAssetIncrease",
  "operatingLiabilityIncrease",
  "totalFinancingNeed",
  "retainedEarningsIncrease",
  "externalFinancing",
] as const;
const widest = [15, 15, 15, 15, 14, 17];

/** The page's six rows of a valid input in cents, in the order shown. */
function rowCents(input: FundingNeedForecastInput) {
  const figures = figuresOf(input);
  const [salesChange, assets, liabilities, need, retained, external] = shownRows.map((key) =>
    cents(figures[key]),
  ) as [bigint, bigint, bigint, bigint, bigint, bigint];
  return { salesChange, assets, liabilities, need, retained, external };
}

describe("MA-29 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateFundingNeedForecast(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: N = ΔA − ΔL, E = N − F − RE; ΔA and ΔL follow ΔS within A0 and L0", () => {
    for (const input of inputs) {
      const { salesChange, assets, liabilities, need, retained, external } = rowCents(input);
      const units = unitsOf(input);
      const facts = [
        need === assets - liabilities,
        external === need - units.financialAssets - retained,
        assets * salesChange >= 0n && liabilities * salesChange >= 0n,
        size(assets) <= units.operatingAssets && size(liabilities) <= units.operatingLiabilities,
      ];
      expect(facts, where(input)).toEqual([true, true, true, true]);
    }
  });

  it("each result: rows within their bounds, grouped at most 15, 14 and 17 characters", () => {
    for (const input of inputs) {
      const { salesChange, assets, liabilities, need, retained, external } = rowCents(input);
      const signedRows = [salesChange, assets, liabilities, need];
      expect(
        signedRows.every((value) => within(value, -MAX, MAX)),
        where(input),
      ).toBe(true);
      expect(within(retained, 0n, MAX) && within(external, FLOOR, MAX), where(input)).toBe(true);
      const figures = figuresOf(input);
      const widths = shownRows.map((key) => grouped(figures[key]).length);
      const fits = widths.every((width, index) => width <= (widest[index] ?? 0));
      expect(fits, where(input)).toBe(true);
    }
  });

  it("the fourteen reachable branches occur; the four unreachable never do", () => {
    const branches = new Set(inputs.map(branchOf));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
  });

  it("falling sales that need external funds: N > 0 and |ΔL| > |ΔA| (D1288 ②)", () => {
    for (const input of inputs.filter((each) => branchOf(each).startsWith("decrease need"))) {
      const { assets, liabilities, need } = rowCents(input);
      expect(need > 0n && size(liabilities) > size(assets), where(input)).toBe(true);
    }
  });

  it("ΔA, ΔL and RE are rounded by the shared roundedUnits, once each", () => {
    const source = readFileSync(
      new URL("../../src/contracts/funding-need-forecast-calc.ts", import.meta.url),
      "utf8",
    );
    expect(source).toContain('import { fixed, roundedUnits } from "./exact-decimal.ts";');
    expect(source.match(/roundedUnits\(/gu)).toHaveLength(3);
    // d1, d2, d5 and d4 are each half a cent: all round away from zero, as roundedUnits does.
    const { halfUp, halfDown, halfLiability, halfRetained } = contrasts;
    const half = roundedUnits(1n, 2n);
    expect(cents(figuresOf(halfUp.inputs).operatingAssetIncrease)).toBe(half);
    expect(cents(figuresOf(halfDown.inputs).operatingAssetIncrease)).toBe(roundedUnits(-1n, 2n));
    expect(cents(figuresOf(halfLiability.inputs).operatingLiabilityIncrease)).toBe(-half);
    const retained = roundedUnits(1n * 5_000n * BASIS_POINTS, BASIS_POINTS * BASIS_POINTS);
    expect(cents(figuresOf(halfRetained.inputs).retainedEarningsIncrease)).toBe(retained);
  });
});
