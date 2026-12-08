import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateDebtInvestment,
  type DebtInvestmentField,
  type DebtInvestmentFieldCode,
  type DebtInvestmentInputs,
  debtInvestmentFieldIssue,
  debtInvestmentFields,
} from "@erp/core/contracts/debt-investment";

/** Teaching sample FA-15 (FAMA-33), the same numbers as `@erp/core/textbook` `fa15DebtInvestment.inputs`. */
export const fa15Inputs: DebtInvestmentInputs = {
  faceValue: "1250000.00",
  couponRatePercent: "4.72",
  periods: "5",
  price: "995000.00",
  transactionCosts: "5000.00",
};
const blankInputs: DebtInvestmentInputs = {
  faceValue: "",
  couponRatePercent: "",
  periods: "",
  price: "",
  transactionCosts: "",
};

/** Each filled field's problem; an empty field is not yet an error. */
function issuesByField(
  inputs: DebtInvestmentInputs,
): Map<DebtInvestmentField, DebtInvestmentFieldCode> {
  return new Map(
    debtInvestmentFields.flatMap(
      (field): (readonly [DebtInvestmentField, DebtInvestmentFieldCode])[] => {
        const code =
          inputs[field] === "" ? undefined : debtInvestmentFieldIssue(field, inputs[field]);
        return code ? [[field, code] as const] : [];
      },
    ),
  );
}

/**
 * FAMA-33 (D1055): five fields calculated in the browser as they are typed, with the same core
 * function the `debtInvestment` interpret scope runs on the server. `result` is the figures or the
 * refusal when no effective rate exists; it is undefined while a field is empty or wrong.
 */
export function useDebtInvestment() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-15` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-15" ? fa15Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-15") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateDebtInvestment(inputs);
  return {
    inputs,
    setField: (field: DebtInvestmentField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(fa15Inputs),
    issues: issuesByField(inputs),
    result: calculated.status === "fieldIssues" ? undefined : calculated,
  };
}

export type DebtInvestmentState = ReturnType<typeof useDebtInvestment>;
