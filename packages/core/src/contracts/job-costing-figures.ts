import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  jobCostingExact,
  type ExactJob,
  type OverheadEffect,
  type Ratio,
} from "./job-costing-calc.ts";
import type { JobCostingInputs, JobStatus } from "./job-costing.ts";

// FAMA-29 (D1031): MA-15's shown layer, the result JSON of the page, the HTTP route and the
// interpret context. Amounts are two-place strings, the rate four places, units whole; each value
// rounds from its own exact value. Keys and their order are D1031's.

export interface JobFigures {
  /** J1..J5 by position. */
  readonly job: string;
  readonly status: JobStatus;
  readonly units: string;
  readonly directMaterials: string;
  readonly directLabour: string;
  readonly appliedOverhead: string;
  readonly totalCost: string;
  /** Null while the job is still in process. */
  readonly unitCost: string | null;
}
export interface JobTotals {
  readonly directMaterials: string;
  readonly directLabour: string;
  readonly appliedOverhead: string;
  readonly totalCost: string;
}
export interface JobCostingFigures {
  /** Never present: the result has no status key, but the union still narrows on it. */
  readonly status?: never;
  readonly predeterminedRate: string;
  readonly jobs: readonly JobFigures[];
  readonly totals: JobTotals;
  readonly workInProcess: string;
  readonly finishedGoods: string;
  readonly costOfGoodsSold: string;
  readonly actualOverhead: string;
  readonly overheadDifference: string;
  readonly differenceEffect: OverheadEffect;
  readonly adjustedCostOfGoodsSold: string;
}

const money = (cents: bigint) => fixed(cents, 2);
/** The shown rate only: four places, half away from zero; nothing calculates with it. */
const RATE_PLACES = 4;
export const shownRate = (rate: Ratio) =>
  fixed(roundedUnits(rate.n * 10n ** BigInt(RATE_PLACES), rate.d), RATE_PLACES);

function shownJob(job: ExactJob, index: number): JobFigures {
  return {
    job: `J${index + 1}`,
    status: job.status,
    units: String(job.units),
    directMaterials: money(job.directMaterials),
    directLabour: money(job.directLabour),
    appliedOverhead: money(job.appliedOverhead),
    totalCost: money(job.totalCost),
    unitCost: job.unitCost && money(roundedUnits(job.unitCost.n, job.unitCost.d)),
  };
}

export function jobCostingFigures(inputs: JobCostingInputs): JobCostingFigures {
  const exact = jobCostingExact(inputs);
  const { rate, totals } = exact;
  return {
    predeterminedRate: shownRate(rate),
    jobs: exact.jobs.map(shownJob),
    totals: {
      directMaterials: money(totals.directMaterials),
      directLabour: money(totals.directLabour),
      appliedOverhead: money(totals.appliedOverhead),
      totalCost: money(totals.totalCost),
    },
    workInProcess: money(exact.workInProcess),
    finishedGoods: money(exact.finishedGoods),
    costOfGoodsSold: money(exact.costOfGoodsSold),
    actualOverhead: money(exact.actualOverhead),
    overheadDifference: money(exact.overheadDifference),
    differenceEffect: exact.differenceEffect,
    adjustedCostOfGoodsSold: money(exact.adjustedCostOfGoodsSold),
  };
}
