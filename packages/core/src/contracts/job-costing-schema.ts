import { z } from "zod";
import { JOB_COSTING_MAX_ROWS, jobCostingFieldIssues } from "./job-costing.ts";

// FAMA-29 (D1031): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
const job = z.strictObject({
  status: text,
  units: text,
  directMaterials: text,
  directLabour: text,
  labourHours: text,
});
/** Exactly these fields, 1–5 jobs, each by `jobCostingFieldIssues`. A `result` sent along fails as unknown. */
export const jobCostingInputSchema = z
  .strictObject({
    budgetedOverhead: text,
    budgetedLabourHours: text,
    actualOverhead: text,
    jobs: z.array(job).min(1).max(JOB_COSTING_MAX_ROWS),
  })
  .superRefine((inputs, context) => {
    for (const { row: at, field = "", code } of jobCostingFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: at === undefined ? [field] : ["jobs", at - 1, field],
        message: code,
      });
  });
