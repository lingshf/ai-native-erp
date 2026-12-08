// MA-15 (FAMA-29, D1031): the task book's five contrasts, beside ma15-job-costing.ts so that file
// stays short. Every expected value is a hand-calculated constant (D841).
import type { JobCostingContrast } from "./job-costing-types.ts";
import { jobInputs, jobRow, ma15JobCosting } from "./ma15-job-costing.ts";

const base = ma15JobCosting;
const allInProcess = base.inputs.jobs.map((job) => ({ ...job, status: "inProcess" as const }));
const exactRateJob = jobInputs("sold", ["3", "100.00", "0.00", "152.00"]);
const halfCentJob = jobInputs("sold", ["1", "0.00", "0.00", "1.00"]);

/** The task book's contrasts 1–5, each with the inputs it changes (shown layer). */
export const ma15Contrasts: {
  readonly overApplied: JobCostingContrast;
  readonly exactlyApplied: JobCostingContrast;
  readonly allInProcess: JobCostingContrast;
  readonly exactRate: JobCostingContrast;
  readonly halfCent: JobCostingContrast;
} = {
  // 1. Actual 58,000 − applied 61,500 = −3,500 over-applied; 100,000 − 3,500.
  overApplied: {
    inputs: { ...base.inputs, actualOverhead: "58000.00" },
    expected: {
      ...base.expected,
      actualOverhead: "58000.00",
      overheadDifference: "-3500.00",
      differenceEffect: "over",
      adjustedCostOfGoodsSold: "96500.00",
    },
  },
  // 2. Actual equals applied: no difference, cost of goods sold unchanged.
  exactlyApplied: {
    inputs: { ...base.inputs, actualOverhead: "61500.00" },
    expected: {
      ...base.expected,
      actualOverhead: "61500.00",
      overheadDifference: "0.00",
      differenceEffect: "zero",
      adjustedCostOfGoodsSold: "100000.00",
    },
  },
  // 3. Every job in process: 182,500 stays in WIP; the 2,000 still closes to cost of goods sold.
  allInProcess: {
    inputs: { ...base.inputs, jobs: allInProcess },
    expected: {
      ...base.expected,
      jobs: base.expected.jobs.map((job) => ({ ...job, status: "inProcess", unitCost: null })),
      workInProcess: "182500.00",
      finishedGoods: "0.00",
      costOfGoodsSold: "0.00",
      adjustedCostOfGoodsSold: "2000.00",
    },
  },
  // 4. r = 100,000 / 3,000 = 100/3 (shown 33.3333); 152 h × 100/3 = 15,200/3 = 5,066.666… → 5,066.67
  //    (33.3333 × 152 = 5,066.6616 would give 5,066.66). 100 + 0 + 5,066.67; / 3 = 1,722.223… .
  exactRate: {
    inputs: {
      budgetedOverhead: "100000.00",
      budgetedLabourHours: "3000.00",
      actualOverhead: "5066.67",
      jobs: [exactRateJob],
    },
    expected: {
      predeterminedRate: "33.3333",
      jobs: [jobRow("J1", exactRateJob, ["5066.67", "5166.67", "1722.22"])],
      totals: {
        directMaterials: "100.00",
        directLabour: "0.00",
        appliedOverhead: "5066.67",
        totalCost: "5166.67",
      },
      workInProcess: "0.00",
      finishedGoods: "0.00",
      costOfGoodsSold: "5166.67",
      actualOverhead: "5066.67",
      overheadDifference: "0.00",
      differenceEffect: "zero",
      adjustedCostOfGoodsSold: "5166.67",
    },
  },
  // 5. r = 1,000 / 8,000 = 0.125; each job 1 h × 0.125 = 0.125 → 0.13 (half away from zero); the
  //    total is 0.13 + 0.13 = 0.26, not 0.25; actual 0.25 − 0.26 = −0.01 over-applied.
  halfCent: {
    inputs: {
      budgetedOverhead: "1000.00",
      budgetedLabourHours: "8000.00",
      actualOverhead: "0.25",
      jobs: [halfCentJob, halfCentJob],
    },
    expected: {
      predeterminedRate: "0.1250",
      jobs: [
        jobRow("J1", halfCentJob, ["0.13", "0.13", "0.13"]),
        jobRow("J2", halfCentJob, ["0.13", "0.13", "0.13"]),
      ],
      totals: {
        directMaterials: "0.00",
        directLabour: "0.00",
        appliedOverhead: "0.26",
        totalCost: "0.26",
      },
      workInProcess: "0.00",
      finishedGoods: "0.00",
      costOfGoodsSold: "0.26",
      actualOverhead: "0.25",
      overheadDifference: "-0.01",
      differenceEffect: "over",
      adjustedCostOfGoodsSold: "0.25",
    },
  },
};
