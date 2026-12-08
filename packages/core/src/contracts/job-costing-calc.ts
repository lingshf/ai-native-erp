import { roundedUnits } from "./exact-decimal.ts";
import type { JobCostingInputs, JobCostingJobInputs, JobStatus } from "./job-costing.ts";

// FAMA-29 (D1031): MA-15's exact layer. Amounts are whole cents and hours whole hundredths of an
// hour, all BigInt. The predetermined rate stays an exact fraction; each job's applied overhead is
// its hours times that exact rate, rounded to the cent (half away from zero) — the one rounding the
// costs carry. Totals add the jobs' cents; nothing is recomputed from a total or a shown rate.

/** An exact fraction in lowest terms; the denominator is always positive. */
export interface Ratio {
  readonly n: bigint;
  readonly d: bigint;
}
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));
function ratio(n: bigint, d: bigint): Ratio {
  const common = gcd(n < 0n ? -n : n, d);
  return { n: n / common, d: d / common };
}

/** A well-formed amount of at most two places as whole hundredths, keeping its sign. */
export function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}

export type OverheadEffect = "under" | "over" | "zero";

export interface ExactJob {
  readonly status: JobStatus;
  readonly units: bigint;
  readonly directMaterials: bigint;
  readonly directLabour: bigint;
  /** Hours × the exact rate, in cents, before rounding. */
  readonly appliedExact: Ratio;
  /** `appliedExact` rounded to the cent: what the job's cost and every total use. */
  readonly appliedOverhead: bigint;
  readonly totalCost: bigint;
  /** Cents per unit, exact; null while the job is still in process. */
  readonly unitCost: Ratio | null;
}
export interface ExactJobTotals {
  readonly directMaterials: bigint;
  readonly directLabour: bigint;
  readonly appliedOverhead: bigint;
  readonly totalCost: bigint;
}
export interface ExactJobCosting {
  /** Budgeted overhead over budgeted hours: currency per labour hour, exact. */
  readonly rate: Ratio;
  readonly jobs: readonly ExactJob[];
  readonly totals: ExactJobTotals;
  readonly workInProcess: bigint;
  readonly finishedGoods: bigint;
  readonly costOfGoodsSold: bigint;
  readonly actualOverhead: bigint;
  /** Actual less applied overhead, in cents: above zero under-applied, below zero over-applied. */
  readonly overheadDifference: bigint;
  readonly differenceEffect: OverheadEffect;
  readonly adjustedCostOfGoodsSold: bigint;
}

/** Cents over hundredths of an hour reduce to currency per hour. */
export function predeterminedRate(
  inputs: Pick<JobCostingInputs, "budgetedOverhead" | "budgetedLabourHours">,
): Ratio {
  return ratio(hundredths(inputs.budgetedOverhead), hundredths(inputs.budgetedLabourHours));
}

/** One job's cost card: materials and labour as entered, overhead at the exact rate. */
function costJob(job: JobCostingJobInputs, rate: Ratio): ExactJob {
  const units = BigInt(job.units);
  const directMaterials = hundredths(job.directMaterials);
  const directLabour = hundredths(job.directLabour);
  // hours (hundredths) × rate (currency per hour) is cents.
  const appliedExact = ratio(hundredths(job.labourHours) * rate.n, rate.d);
  const appliedOverhead = roundedUnits(appliedExact.n, appliedExact.d);
  const totalCost = directMaterials + directLabour + appliedOverhead;
  const status = job.status as JobStatus;
  return {
    status,
    units,
    directMaterials,
    directLabour,
    appliedExact,
    appliedOverhead,
    totalCost,
    unitCost: status === "inProcess" ? null : ratio(totalCost, units),
  };
}

function sumTotals(jobs: readonly ExactJob[]): ExactJobTotals {
  const sum = (pick: (job: ExactJob) => bigint) => jobs.reduce((total, j) => total + pick(j), 0n);
  return {
    directMaterials: sum((j) => j.directMaterials),
    directLabour: sum((j) => j.directLabour),
    appliedOverhead: sum((j) => j.appliedOverhead),
    totalCost: sum((j) => j.totalCost),
  };
}

/** Where the costs sit at the period end: the three always add up to the total job cost. */
function costFlows(jobs: readonly ExactJob[]) {
  const costOf = (status: JobStatus) =>
    jobs.reduce((total, j) => (j.status === status ? total + j.totalCost : total), 0n);
  return {
    workInProcess: costOf("inProcess"),
    finishedGoods: costOf("finished"),
    costOfGoodsSold: costOf("sold"),
  };
}

function effectOf(difference: bigint): OverheadEffect {
  if (difference === 0n) return "zero";
  return difference > 0n ? "under" : "over";
}

/** The exact figures of well-formed inputs; the whole difference closes to cost of goods sold. */
export function jobCostingExact(inputs: JobCostingInputs): ExactJobCosting {
  const rate = predeterminedRate(inputs);
  const jobs = inputs.jobs.map((job) => costJob(job, rate));
  const totals = sumTotals(jobs);
  const flows = costFlows(jobs);
  const actualOverhead = hundredths(inputs.actualOverhead);
  const overheadDifference = actualOverhead - totals.appliedOverhead;
  return {
    rate,
    jobs,
    totals,
    ...flows,
    actualOverhead,
    overheadDifference,
    differenceEffect: effectOf(overheadDifference),
    adjustedCostOfGoodsSold: flows.costOfGoodsSold + overheadDifference,
  };
}
