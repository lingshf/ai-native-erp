import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateJobCosting,
  JOB_COSTING_MAX_ROWS,
  type JobCostingInputs,
  type JobCostingIssueCode,
  type JobCostingJobInputs,
  type JobCostingRowField,
  type JobCostingWholeField,
  jobCostingFieldIssues,
  jobCostingRate,
} from "@erp/core/contracts/job-costing";

const job = (
  status: string,
  units: string,
  directMaterials: string,
  directLabour: string,
  labourHours: string,
): JobCostingJobInputs => ({ status, units, directMaterials, directLabour, labourHours });

/** Teaching sample MA-15 (FAMA-29), the same numbers as `@erp/core/textbook` `ma15JobCosting.inputs`. */
export const ma15Inputs: JobCostingInputs = {
  budgetedOverhead: "480000.00",
  budgetedLabourHours: "16000.00",
  actualOverhead: "63500.00",
  jobs: [
    job("sold", "100", "40000.00", "24000.00", "1200.00"),
    job("finished", "50", "18000.00", "9000.00", "450.00"),
    job("inProcess", "80", "22000.00", "8000.00", "400.00"),
  ],
};
const blankJob = job("", "", "", "", "");
const blankInputs: JobCostingInputs = {
  budgetedOverhead: "",
  budgetedLabourHours: "",
  actualOverhead: "",
  jobs: [blankJob],
};

/** Where an issue is shown: a whole-set field, or `${row}-${field}` for a job's field. */
export type JobCostingSpot = JobCostingWholeField | `${number}-${JobCostingRowField}`;
export const rowSpot = (at: number, field: JobCostingRowField): JobCostingSpot => `${at}-${field}`;

/** Each typed field's problem; an empty field is not yet an error, the result simply waits. */
function issuesBySpot(inputs: JobCostingInputs): Map<JobCostingSpot, JobCostingIssueCode> {
  return new Map(
    jobCostingFieldIssues(inputs).flatMap(({ row, field, code }) => {
      if (field === undefined) return [];
      if (row === undefined) {
        const whole = field as JobCostingWholeField;
        return inputs[whole] === "" ? [] : [[whole, code] as const];
      }
      const rowField = field as JobCostingRowField;
      return inputs.jobs[row - 1]?.[rowField] === ""
        ? []
        : [[rowSpot(row, rowField), code] as const];
    }),
  );
}

/**
 * FAMA-29 (D1031): three whole-set fields and one row per job (1 to 5), calculated in the browser
 * as they are typed with the same core function the `jobCosting` interpret scope runs on the
 * server.
 */
export function useJobCosting() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-15` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "MA-15" ? ma15Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-15") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const setJobs = (change: (jobs: readonly JobCostingJobInputs[]) => JobCostingJobInputs[]) =>
    setInputs((current) => ({ ...current, jobs: change(current.jobs) }));
  const calculated = calculateJobCosting(inputs);
  return {
    inputs,
    setWhole: (field: JobCostingWholeField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    setRowField: (index: number, field: JobCostingRowField, value: string) =>
      setJobs((jobs) =>
        jobs.map((row, at) => (at === index ? { ...row, [field]: value.trim() } : row)),
      ),
    addRow: () => setJobs((jobs) => [...jobs, blankJob]),
    removeRow: (index: number) => setJobs((jobs) => jobs.filter((_row, at) => at !== index)),
    loadSample: () => setInputs(ma15Inputs),
    canAdd: inputs.jobs.length < JOB_COSTING_MAX_ROWS,
    // The 1..5 count rule: removing every row is the only way to break it on this page.
    noRows: inputs.jobs.length === 0,
    issues: issuesBySpot(inputs),
    // Shown beside the budget as soon as its two fields are valid, whatever the jobs hold.
    rate: jobCostingRate(inputs),
    result: calculated.status === "invalid" ? undefined : calculated,
  };
}

export type JobCostingState = ReturnType<typeof useJobCosting>;
