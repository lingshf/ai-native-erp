// FAMA-29 (D1031, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1), the status enum and the 1–5 jobs. The component and HTTP layers
// assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateJobCosting,
  type JobCostingField,
  jobCostingFieldIssue,
  type JobCostingInputs,
} from "@erp/core/contracts/job-costing";
import { jobCostingInputSchema } from "@erp/core/contracts/job-costing-schema";
import { ma15JobCosting as ma15 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const wholeBounds = [
  ["budgetedOverhead", "0", "-0.01", "too_small"],
  ["budgetedOverhead", MAX, OVER, "too_large"],
  ["budgetedLabourHours", "0.01", "0", "too_small"],
  ["budgetedLabourHours", MAX, OVER, "too_large"],
  ["budgetedLabourHours", "0.25", "0.255", "invalid_decimal"],
  ["actualOverhead", "0", "-0.01", "too_small"],
  ["actualOverhead", MAX, OVER, "too_large"],
] as const;
const rowBounds = (["directMaterials", "directLabour", "labourHours"] as const)
  .flatMap((field) => [
    [field, "0", "-0.01", "too_small"],
    [field, MAX, OVER, "too_large"],
    [field, "0.25", "0.255", "invalid_decimal"],
  ])
  .concat([
    ["units", "1", "0", "too_small"],
    ["units", "1000000000", "1000000001", "too_large"],
    ["units", "2", "1.5", "invalid_integer"],
    ["status", "inProcess", "shipped", "unknown_status"],
  ]) as readonly (readonly [JobCostingField, string, string, string])[];

const withRow = (field: JobCostingField, value: string): JobCostingInputs => ({
  ...ma15.inputs,
  jobs: ma15.inputs.jobs.map((job, index) => (index === 0 ? { ...job, [field]: value } : job)),
});
const [firstJob] = ma15.inputs.jobs;
if (!firstJob) throw new Error("MA-15 has jobs");
const jobs = (count: number) => ({
  ...ma15.inputs,
  jobs: Array.from({ length: count }, () => firstJob),
});

describe("MA-15 field bounds (unit layer)", () => {
  it.each(wholeBounds)("%s accepts %s and refuses %s", (field, last, next, code) => {
    expect(jobCostingFieldIssue(field, last)).toBeUndefined();
    expect(jobCostingFieldIssue(field, next)).toBe(code);
    expect(calculateJobCosting({ ...ma15.inputs, [field]: last }).status).not.toBe("invalid");
    expect(calculateJobCosting({ ...ma15.inputs, [field]: next })).toEqual({
      status: "invalid",
      issues: [{ field, code }],
    });
    const parsed = jobCostingInputSchema.safeParse({ ...ma15.inputs, [field]: next });
    expect(parsed.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
  });

  it.each(rowBounds)("job %s accepts %s and refuses %s", (field, last, next, code) => {
    expect(jobCostingFieldIssue(field, last)).toBeUndefined();
    expect(jobCostingFieldIssue(field, next)).toBe(code);
    expect(calculateJobCosting(withRow(field, last)).status).not.toBe("invalid");
    expect(calculateJobCosting(withRow(field, next))).toEqual({
      status: "invalid",
      issues: [{ row: 1, field, code }],
    });
    const parsed = jobCostingInputSchema.safeParse(withRow(field, next));
    expect(parsed.error?.issues.map((issue) => issue.path)).toEqual([["jobs", 0, field]]);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000", "-", "1."])("refuses %j as a decimal", (text) => {
    expect(jobCostingFieldIssue("actualOverhead", text)).toBe("invalid_decimal");
  });

  it.each(["", "1.0", "+1", "01", "1e3"])("refuses %j as whole units", (text) => {
    expect(jobCostingFieldIssue("units", text)).toBe("invalid_integer");
  });

  it("accepts 1 and 5 jobs; refuses 0 and 6", () => {
    for (const count of [1, 5]) {
      expect(jobCostingInputSchema.safeParse(jobs(count)).success).toBe(true);
      expect(calculateJobCosting(jobs(count)).status).not.toBe("invalid");
    }
    for (const count of [0, 6]) {
      expect(jobCostingInputSchema.safeParse(jobs(count)).success).toBe(false);
      expect(calculateJobCosting(jobs(count))).toEqual({
        status: "invalid",
        issues: [{ code: "jobs_out_of_range" }],
      });
    }
  });

  it("refuses a sent result and any other extra field, on the set or on a job", () => {
    for (const extra of [{ result: ma15.expected }, { note: "x" }])
      expect(jobCostingInputSchema.safeParse({ ...ma15.inputs, ...extra }).success).toBe(false);
    const extraOnJob = { ...ma15.inputs, jobs: [{ ...ma15.inputs.jobs[0], unitCost: "1.00" }] };
    expect(jobCostingInputSchema.safeParse(extraOnJob).success).toBe(false);
  });
});
