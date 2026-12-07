import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CAPITAL_BUDGET_MAX_YEARS,
  type CapitalBudgetInputs,
  type CapitalBudgetIssue,
  calculateCapitalBudget,
} from "@erp/core/contracts/capital-budgeting";

/** Teaching sample MA-6 (FAMA-13), the same numbers as `@erp/core/textbook` `ma6CapitalBudgeting.inputs`. */
export const ma6Inputs: CapitalBudgetInputs = {
  initialInvestment: "100000",
  discountRate: "10",
  cashFlows: ["30000", "30000", "30000", "30000", "40000"],
};
const blankInputs: CapitalBudgetInputs = {
  initialInvestment: "",
  discountRate: "",
  cashFlows: [""],
};

/** Where an issue is shown: the investment, the rate, or the year of a cash flow. */
export type CapitalBudgetSpot = "initialInvestment" | "discountRate" | `year${number}`;
const spotOf = ({ field, year }: CapitalBudgetIssue): CapitalBudgetSpot | undefined =>
  field === "cashFlows" ? (year === undefined ? undefined : `year${year}`) : field;
const valueAt = (inputs: CapitalBudgetInputs, { field, year }: CapitalBudgetIssue) =>
  field === "cashFlows" ? inputs.cashFlows[(year ?? 0) - 1] : inputs[field];

/**
 * FAMA-13 (D904): the investment, the rate and 1..30 yearly cash flows, calculated in the browser
 * with the same core function the `capitalBudget` interpret scope runs on the server. An empty
 * field is not yet an error; any other broken field clears the result and shows its issue.
 */
export function useCapitalBudgeting() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-16 (D962): the deep link `?sample=MA-6` is the first state, as on FA-6
  // (FLAKE-15), so it is never written over what the user has typed. The effect only takes it out of
  // the address. Kept in this chunk: a shared hook costs a chunk on every page (bundle budget).
  const [inputs, setInputs] = useState<CapitalBudgetInputs>(() =>
    params.get("sample") === "MA-6" ? ma6Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-6") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateCapitalBudget(inputs);
  const issues = calculated.status === "invalid" ? calculated.issues : [];
  const fieldIssues = new Map(
    issues.flatMap((issue) => {
      const spot = spotOf(issue);
      return spot && valueAt(inputs, issue) !== "" ? [[spot, issue.code] as const] : [];
    }),
  );
  const flows = inputs.cashFlows;
  return {
    inputs,
    setField: (field: "initialInvestment" | "discountRate", value: string) =>
      setInputs({ ...inputs, [field]: value.trim() }),
    setCashFlow: (index: number, value: string) =>
      setInputs({
        ...inputs,
        cashFlows: flows.map((flow, at) => (at === index ? value.trim() : flow)),
      }),
    canAddYear: flows.length < CAPITAL_BUDGET_MAX_YEARS,
    addYear: () => setInputs({ ...inputs, cashFlows: [...flows, ""] }),
    removeYear: (index: number) =>
      setInputs({ ...inputs, cashFlows: flows.filter((_flow, at) => at !== index) }),
    loadSample: () => setInputs(ma6Inputs),
    fieldIssues,
    result: calculated.status === "result" ? calculated : undefined,
  };
}

export type CapitalBudgetingState = ReturnType<typeof useCapitalBudgeting>;
