import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateProcessCosting,
  type ProcessCostingField,
  type ProcessCostingInputs,
  type ProcessCostingIssue,
  type ProcessCostingIssueCode,
  processCostingFields,
} from "@erp/core/contracts/process-costing";

/** Teaching sample MA-8 (FAMA-17), the same numbers as `@erp/core/textbook` `ma8ProcessCosting.inputs`. */
export const ma8Inputs: ProcessCostingInputs = {
  openingUnits: "200",
  openingCompletion: "50",
  openingMaterials: "4000.00",
  openingConversion: "1480.00",
  unitsStarted: "1000",
  unitsCompleted: "900",
  endingCompletion: "40",
  currentMaterials: "26000.00",
  currentConversion: "23000.00",
};
const blankInputs = Object.fromEntries(
  processCostingFields.map((field) => [field, ""]),
) as ProcessCostingInputs;

/** Each field's issue; an empty field is not yet an error, so its issue is left out. */
function fieldIssues(inputs: ProcessCostingInputs, issues: readonly ProcessCostingIssue[]) {
  return new Map<ProcessCostingField, ProcessCostingIssueCode>(
    issues.flatMap(({ field, code }) =>
      field && inputs[field] !== "" ? [[field, code] as const] : [],
    ),
  );
}

/**
 * FAMA-17 (D937): nine fixed fields, calculated in the browser as they are typed with the same
 * core function the `processCosting` interpret scope runs on the server.
 */
export function useProcessCosting() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-16 (D962): the deep link `?sample=MA-8` is the first state, as on FA-6
  // (FLAKE-15), so it is never written over what the user has typed. The effect only takes it out of
  // the address. Kept in this chunk: a shared hook costs a chunk on every page (bundle budget).
  const [inputs, setInputs] = useState<ProcessCostingInputs>(() =>
    params.get("sample") === "MA-8" ? ma8Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-8") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateProcessCosting(inputs);
  const issues = calculated.status === "invalid" ? calculated.issues : [];
  return {
    inputs,
    setField: (field: ProcessCostingField, value: string) =>
      setInputs({ ...inputs, [field]: value }),
    loadSample: () => setInputs(ma8Inputs),
    issues: fieldIssues(inputs, issues),
    /** Zero equivalent units is about the inputs as a whole, not one field. */
    wholeIssues: issues.filter(({ field }) => field === undefined),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type ProcessCostingState = ReturnType<typeof useProcessCosting>;
