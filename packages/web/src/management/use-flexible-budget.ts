import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateFlexibleBudget,
  type FlexibleBudgetInputKey,
  type FlexibleBudgetInputs,
  type FlexibleBudgetIssueCode,
  flexibleBudgetInputKeys,
} from "@erp/core/contracts/flexible-budget";

/** Teaching sample MA-5 (FAMA-12), the same numbers as `@erp/core/textbook` `ma5FlexibleBudget.inputs`. */
export const ma5Inputs: FlexibleBudgetInputs = {
  budgetUnits: "1200",
  actualUnits: "1000",
  standardPrice: "90",
  actualPrice: "88",
  standardMaterialPerUnit: "30",
  standardLaborPerUnit: "20",
  standardHoursPerUnit: "0.5",
  variableOverheadRate: "8",
  fixedOverheadBudget: "12000",
  actualMaterial: "30450",
  actualLabor: "21320",
  actualHours: "520",
  actualVariableOverhead: "4420",
  actualFixedOverhead: "12500",
};
const blankInputs = Object.fromEntries(
  flexibleBudgetInputKeys.map((key) => [key, ""]),
) as FlexibleBudgetInputs;

/**
 * FAMA-12 (D903): the fourteen inputs and their calculation in the browser, with the same core
 * function the `flexibleBudget` interpret scope runs on the server. An empty field is not yet an
 * error; any other broken field clears the result and shows its issue.
 */
export function useFlexibleBudget() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-16 (D962): the deep link `?sample=MA-5` is the first state, as on FA-6
  // (FLAKE-15), so it is never written over what the user has typed. The effect only takes it out of
  // the address. Kept in this chunk: a shared hook costs a chunk on every page (bundle budget).
  const [inputs, setInputs] = useState<FlexibleBudgetInputs>(() =>
    params.get("sample") === "MA-5" ? ma5Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-5") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateFlexibleBudget(inputs);
  const fieldIssues = new Map<FlexibleBudgetInputKey, FlexibleBudgetIssueCode>(
    calculated.status === "invalid"
      ? calculated.issues
          .filter(({ key }) => inputs[key] !== "")
          .map(({ key, code }) => [key, code])
      : [],
  );
  return {
    inputs,
    setField: (key: FlexibleBudgetInputKey, value: string) =>
      setInputs({ ...inputs, [key]: value.trim() }),
    loadSample: () => setInputs(ma5Inputs),
    fieldIssues,
    result: calculated.status === "result" ? calculated : undefined,
  };
}
