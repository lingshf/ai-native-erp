import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { DebtInvestmentField } from "@erp/core/contracts/debt-investment";
import {
  type AssessmentField,
  assessmentLimit,
  calculateExpectedCreditLoss,
  type ExpectedCreditLossFieldCode,
  type ExpectedCreditLossInputs,
  type ExpectedCreditLossIssuePath,
} from "@erp/core/contracts/expected-credit-loss";

/** Teaching sample FA-18 (FAMA-36), the same numbers as `@erp/core/textbook` `fa18ExpectedCreditLoss.inputs`. */
export const fa18Inputs: ExpectedCreditLossInputs = {
  faceValue: "1250000.00",
  couponRatePercent: "4.72",
  periods: "5",
  price: "995000.00",
  transactionCosts: "5000.00",
  assessments: [
    { stage: "1", expectedLoss: "8000.00" },
    { stage: "2", expectedLoss: "45000.00" },
    { stage: "3", expectedLoss: "200000.00" },
    { stage: "3", expectedLoss: "230000.00" },
  ],
};
const blankAssessment = { stage: "1", expectedLoss: "" } as const;
const blankInputs: ExpectedCreditLossInputs = {
  faceValue: "",
  couponRatePercent: "",
  periods: "",
  price: "",
  transactionCosts: "",
  assessments: [blankAssessment],
};

/** A field's key in the issue map: its name, `assessments`, or `assessments.<index>.<field>`. */
export const issueKey = (path: ExpectedCreditLossIssuePath) => path.join(".");

/** The value at an issue's path; an empty value is not yet an error. */
function valueAt(inputs: ExpectedCreditLossInputs, path: ExpectedCreditLossIssuePath) {
  if (path[0] !== "assessments") return inputs[path[0]];
  return path.length === 3 ? inputs.assessments[path[1]]?.[path[2]] : undefined;
}

/** Each filled field's problem keyed by `issueKey`, and the carrying-amount caps once known. */
function fieldProblems(inputs: ExpectedCreditLossInputs) {
  const calculated = calculateExpectedCreditLoss(inputs);
  if (calculated.status !== "fieldIssues")
    return { issues: new Map<string, ExpectedCreditLossFieldCode>(), calculated };
  const issues = new Map(
    calculated.issues
      .filter(({ path }) => valueAt(inputs, path) !== "")
      .map(({ path, code }) => [issueKey(path), code] as const),
  );
  return { issues, closingGross: calculated.closingGross, calculated: undefined };
}

/** The deep link's sample, read once (FAMA-09 D880, FLAKE-15 D951). */
function useSampleLink() {
  const [params, setParams] = useSearchParams();
  const [linked] = useState(() => params.get("sample") === "FA-18");
  useEffect(() => {
    if (params.get("sample") !== "FA-18") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  return linked;
}

/**
 * FAMA-36 (D1070): the bond and its period-end assessments, calculated in the browser as they are
 * typed with the same core function the `expectedCreditLoss` interpret scope runs on the server.
 * Assessments are added and removed only at the tail, so filled values stay. `result` is the
 * figures or FIN-1's refusal; undefined while a field is empty or wrong.
 */
export function useExpectedCreditLoss() {
  const linked = useSampleLink();
  const [inputs, setInputs] = useState(() => (linked ? fa18Inputs : blankInputs));
  type Assessments = ExpectedCreditLossInputs["assessments"];
  const setAssessments = (change: (rows: Assessments) => Assessments) =>
    setInputs((current) => ({ ...current, assessments: change(current.assessments) }));
  const { issues, closingGross, calculated } = fieldProblems(inputs);
  const limit = assessmentLimit(inputs.periods);
  return {
    inputs,
    limit,
    setField: (field: DebtInvestmentField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    setAssessment: (index: number, field: AssessmentField, value: string) =>
      setAssessments((rows) =>
        rows.map((row, at) => (at === index ? { ...row, [field]: value.trim() } : row)),
      ),
    addPeriod: () =>
      setAssessments((rows) => (rows.length < limit ? [...rows, blankAssessment] : rows)),
    removePeriod: () => setAssessments((rows) => (rows.length > 1 ? rows.slice(0, -1) : rows)),
    loadSample: () => setInputs(fa18Inputs),
    issues,
    closingGross,
    result: calculated,
  };
}

export type ExpectedCreditLossState = ReturnType<typeof useExpectedCreditLoss>;
