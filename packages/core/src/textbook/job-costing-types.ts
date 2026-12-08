// MA-15 (FAMA-29, D1031): the job-costing sample shape. Decimal strings, two places (the rate
// four); units are whole numbers. The textbook layer cannot import contracts, so these mirror
// contracts/job-costing.ts and contracts/job-costing-figures.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export type JobSampleStatus = "sold" | "finished" | "inProcess";
export interface JobSampleInputs {
  readonly status: JobSampleStatus;
  readonly units: string;
  readonly directMaterials: string;
  readonly directLabour: string;
  readonly labourHours: string;
}
export interface JobCostingSampleInputs {
  readonly budgetedOverhead: string;
  readonly budgetedLabourHours: string;
  readonly actualOverhead: string;
  readonly jobs: readonly JobSampleInputs[];
}
export interface JobExpectation {
  readonly job: string;
  readonly status: JobSampleStatus;
  readonly units: string;
  readonly directMaterials: string;
  readonly directLabour: string;
  readonly appliedOverhead: string;
  readonly totalCost: string;
  readonly unitCost: string | null;
}
/** Keys and order as the scope's `result`. */
export interface JobCostingExpectation {
  readonly predeterminedRate: string;
  readonly jobs: readonly JobExpectation[];
  readonly totals: {
    readonly directMaterials: string;
    readonly directLabour: string;
    readonly appliedOverhead: string;
    readonly totalCost: string;
  };
  readonly workInProcess: string;
  readonly finishedGoods: string;
  readonly costOfGoodsSold: string;
  readonly actualOverhead: string;
  readonly overheadDifference: string;
  readonly differenceEffect: "under" | "over" | "zero";
  readonly adjustedCostOfGoodsSold: string;
}
export interface JobCostingContrast {
  readonly inputs: JobCostingSampleInputs;
  readonly expected: JobCostingExpectation;
}
export interface JobCostingScenario extends JobCostingContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
