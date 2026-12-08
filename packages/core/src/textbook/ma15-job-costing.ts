// MA-15 (FAMA-29, D1031): job order costing. Three jobs take direct materials and labour as they
// are, and overhead at a predetermined rate set from the year's budget; the period's actual
// overhead differs from what was applied, and the whole under-applied amount closes to cost of
// goods sold. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant, never computed by the system under test (D841).
import type {
  JobCostingScenario,
  JobExpectation,
  JobSampleInputs,
  JobSampleStatus,
} from "./job-costing-types.ts";

/** One job's inputs: status, units, materials, labour, hours. */
export const jobInputs = (
  status: JobSampleStatus,
  [units, directMaterials, directLabour, labourHours]: readonly [string, string, string, string],
): JobSampleInputs => ({ status, units, directMaterials, directLabour, labourHours });

/** One job's result row: inputs echoed, then applied overhead, total cost and unit cost. */
export const jobRow = (
  job: string,
  { status, units, directMaterials, directLabour }: JobSampleInputs,
  [appliedOverhead, totalCost, unitCost]: readonly [string, string, string | null],
): JobExpectation => ({
  job,
  status,
  units,
  directMaterials,
  directLabour,
  appliedOverhead,
  totalCost,
  unitCost,
});

const j1 = jobInputs("sold", ["100", "40000.00", "24000.00", "1200.00"]);
const j2 = jobInputs("finished", ["50", "18000.00", "9000.00", "450.00"]);
const j3 = jobInputs("inProcess", ["80", "22000.00", "8000.00", "400.00"]);

export const ma15JobCosting: JobCostingScenario = {
  id: "MA-15",
  title: "按订单归集成本的分批法 / Job order costing for a custom manufacturer",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["4 Job Order Costing"] },
    { book: "renda-guanli", chapters: ["产品成本计算：分批法"] },
    { book: "cpa-caiwu-chengben", chapters: ["产品成本计算"] },
  ],
  inputs: {
    budgetedOverhead: "480000.00",
    budgetedLabourHours: "16000.00",
    actualOverhead: "63500.00",
    jobs: [j1, j2, j3],
  },
  expected: {
    predeterminedRate: "30.0000", // 480,000 / 16,000
    jobs: [
      // 1,200 h × 30 = 36,000; 40,000 + 24,000 + 36,000 = 100,000; / 100
      jobRow("J1", j1, ["36000.00", "100000.00", "1000.00"]),
      // 450 h × 30 = 13,500; 18,000 + 9,000 + 13,500 = 40,500; / 50
      jobRow("J2", j2, ["13500.00", "40500.00", "810.00"]),
      // 400 h × 30 = 12,000; 22,000 + 8,000 + 12,000 = 42,000; still in process
      jobRow("J3", j3, ["12000.00", "42000.00", null]),
    ],
    totals: {
      directMaterials: "80000.00",
      directLabour: "41000.00",
      appliedOverhead: "61500.00",
      totalCost: "182500.00",
    },
    workInProcess: "42000.00", // J3
    finishedGoods: "40500.00", // J2
    costOfGoodsSold: "100000.00", // J1
    actualOverhead: "63500.00",
    overheadDifference: "2000.00", // 63,500 − 61,500, under-applied
    differenceEffect: "under",
    adjustedCostOfGoodsSold: "102000.00", // 100,000 + 2,000
  },
};
