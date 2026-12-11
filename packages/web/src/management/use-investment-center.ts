import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateInvestmentCenter,
  investmentCenterClaims,
  type InvestmentCenterField,
  type InvestmentCenterInputs,
  type InvestmentCenterIssue,
  type InvestmentCenterIssueCode,
} from "@erp/core/contracts/investment-center";

/** Teaching sample MA-13 (FAMA-26), the same numbers as `@erp/core/textbook` `ma13InvestmentCenter.inputs`. */
export const ma13Inputs: InvestmentCenterInputs = {
  sales: "2000000.00",
  operatingIncome: "200000.00",
  averageAssets: "1000000.00",
  requiredRate: "15.00",
  projectInvestment: "300000.00",
  projectIncome: "54000.00",
};
const blankInputs: InvestmentCenterInputs = {
  sales: "",
  operatingIncome: "",
  averageAssets: "",
  requiredRate: "",
  projectInvestment: "",
  projectIncome: "",
};

/**
 * The problem shown beside each field. An empty required field is not yet an error; a half-filled
 * project is, and is shown beside the project field still empty.
 */
function fieldIssues(inputs: InvestmentCenterInputs, issues: readonly InvestmentCenterIssue[]) {
  const shown = new Map<InvestmentCenterField, InvestmentCenterIssueCode>();
  for (const { field, code } of issues) {
    if (field && inputs[field] !== "") shown.set(field, code);
    if (!field)
      shown.set(inputs.projectIncome === "" ? "projectIncome" : "projectInvestment", code);
  }
  return shown;
}

/**
 * FAMA-26 (D1007): six fixed fields, calculated in the browser as they are typed with the same core
 * function the `investmentCenter` interpret scope runs on the server.
 */
export function useInvestmentCenter() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-13` is the first state; the effect
  // below only takes `sample` out of the address.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "MA-13" ? ma13Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-13") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateInvestmentCenter(inputs);
  const valid = calculated.status !== "invalid";
  // The conflict's title and wording turn on the project's exact residual income being 0, never
  // the shown one (D1158 ⑥): `investmentCenterClaims` decides it, the page only reads it.
  const projectBreaksEven = valid && investmentCenterClaims(inputs).projectBreaksEven;
  return {
    inputs,
    setField: (field: InvestmentCenterField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(ma13Inputs),
    issues: fieldIssues(inputs, valid ? [] : calculated.issues),
    result: valid ? calculated : undefined,
    projectBreaksEven,
  };
}

export type InvestmentCenterState = ReturnType<typeof useInvestmentCenter>;
