// FAMA-29 (D1031) AC 1–2: MA-15's hand-calculated figures and the five contrasts, every key and its
// order; the exact layer of the two rounding cases; and the invariants WIP + FG + COGS = total cost
// and adjusted COGS = COGS + difference, for every case and the limit combination.
import { describe, expect, it } from "vitest";
import {
  calculateJobCosting,
  type JobCostingInputs,
  jobCostingExact,
  jobCostingRate,
} from "@erp/core/contracts/job-costing";
import { ma15Contrasts, ma15JobCosting as ma15 } from "@erp/core/textbook";

const MAX = "999999999.99";
/** Two-place decimal text as whole cents. */
const cents = (text: string) => BigInt(text.replace(".", ""));
const atLimitJob = {
  status: "sold",
  units: "1",
  directMaterials: MAX,
  directLabour: MAX,
  labourHours: MAX,
} as const;
/** Five sold jobs, every amount at its limit, a rate of exactly 1 and no actual overhead. */
const atLimit: JobCostingInputs = {
  budgetedOverhead: MAX,
  budgetedLabourHours: MAX,
  actualOverhead: "0.00",
  jobs: Array.from({ length: 5 }, () => atLimitJob),
};
const cases: readonly [string, JobCostingInputs][] = [
  ["sample", ma15.inputs],
  ...Object.entries(ma15Contrasts).map(([k, c]): [string, JobCostingInputs] => [k, c.inputs]),
  ["every field at its limit", atLimit],
];

describe("MA-15 job order costing", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    const result = calculateJobCosting(ma15.inputs);
    expect(result).toEqual(ma15.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma15.expected));
  });

  it.each(Object.entries(ma15Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    const result = calculateJobCosting(contrast.inputs);
    expect(result).toEqual(contrast.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(contrast.expected));
  });
});

describe("MA-15 precision and invariants", () => {
  it("sample, exact layer: rate 30 per hour, J1 applies 36,000.00 exactly", () => {
    const exact = jobCostingExact(ma15.inputs);
    expect(exact.rate).toEqual({ n: 30n, d: 1n });
    expect(exact.jobs[0]?.appliedExact).toEqual({ n: 3_600_000n, d: 1n });
    expect(exact.jobs[2]?.unitCost).toBeNull();
  });

  it("case 4, exact layer: rate 100/3, applied 1,520,000/3 cents, unit cost 1,550,000/9 cents", () => {
    const exact = jobCostingExact(ma15Contrasts.exactRate.inputs);
    expect(exact.rate).toEqual({ n: 100n, d: 3n });
    expect(exact.jobs[0]?.appliedExact).toEqual({ n: 1_520_000n, d: 3n });
    expect(exact.jobs[0]?.appliedOverhead).toBe(506_667n);
    // (10,000 + 506,667) cents / 3 units
    expect(exact.jobs[0]?.unitCost).toEqual({ n: 516_667n, d: 3n });
  });

  it("shows the rate from the two budget fields alone, equal to the full result's", () => {
    const { budgetedOverhead, budgetedLabourHours } = ma15Contrasts.exactRate.inputs;
    const budget = { budgetedOverhead, budgetedLabourHours };
    expect(jobCostingRate(budget)).toBe(ma15Contrasts.exactRate.expected.predeterminedRate);
    expect(jobCostingRate({ ...ma15.inputs, actualOverhead: "x", jobs: [] })).toBe("30.0000");
    expect(jobCostingRate({ ...budget, budgetedLabourHours: "0.00" })).toBeUndefined();
    expect(jobCostingRate({ ...budget, budgetedOverhead: "" })).toBeUndefined();
  });

  it("case 5, exact layer: rate 1/8, each job 25/2 cents rounded to 13 before adding", () => {
    const exact = jobCostingExact(ma15Contrasts.halfCent.inputs);
    expect(exact.rate).toEqual({ n: 1n, d: 8n });
    expect(exact.jobs.map((job) => job.appliedExact)).toEqual([
      { n: 25n, d: 2n },
      { n: 25n, d: 2n },
    ]);
    expect(exact.totals.appliedOverhead).toBe(26n);
    expect(exact.overheadDifference).toBe(-1n);
  });

  it.each(cases)("%s: WIP + FG + COGS = total cost; adjusted = COGS + difference", (_, inputs) => {
    const result = calculateJobCosting(inputs);
    if (result.status === "invalid") throw new Error("every case is valid");
    expect(
      cents(result.workInProcess) + cents(result.finishedGoods) + cents(result.costOfGoodsSold),
    ).toBe(cents(result.totals.totalCost));
    expect(cents(result.adjustedCostOfGoodsSold)).toBe(
      cents(result.costOfGoodsSold) + cents(result.overheadDifference),
    );
    expect(cents(result.overheadDifference)).toBe(
      cents(result.actualOverhead) - cents(result.totals.appliedOverhead),
    );
  });

  it("calculates every field at its limit without overflow or lost precision", () => {
    // Each job 3 × 999,999,999.99 = 2,999,999,999.97; five of them 14,999,999,999.85; the applied
    // 5 × 999,999,999.99 = 4,999,999,999.95 is all over-applied against no actual overhead.
    expect(calculateJobCosting(atLimit)).toMatchObject({
      predeterminedRate: "1.0000",
      jobs: Array.from({ length: 5 }, (_, i) => ({
        job: `J${i + 1}`,
        appliedOverhead: MAX,
        totalCost: "2999999999.97",
        unitCost: "2999999999.97",
      })),
      totals: { appliedOverhead: "4999999999.95", totalCost: "14999999999.85" },
      costOfGoodsSold: "14999999999.85",
      overheadDifference: "-4999999999.95",
      differenceEffect: "over",
      adjustedCostOfGoodsSold: "9999999999.90",
    });
  });
});
