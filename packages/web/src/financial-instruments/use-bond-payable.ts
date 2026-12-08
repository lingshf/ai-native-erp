import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  type BondPayableField,
  type BondPayableFieldCode,
  type BondPayableInputs,
  bondPayableFieldIssues,
  calculateBondPayable,
} from "@erp/core/contracts/bond-payable";

/** Teaching sample FA-19 (FAMA-37), the same numbers as `@erp/core/textbook` `fa19BondPayable.inputs`. */
export const fa19Inputs: BondPayableInputs = {
  faceValue: "100000.00",
  couponRatePercent: "2.00",
  periods: "5",
  marketRatePercent: "5.00",
  proceeds: "100000.00",
  conversionPeriod: "2",
  shareCapital: "10000.00",
};
const blankInputs: BondPayableInputs = {
  faceValue: "",
  couponRatePercent: "",
  periods: "",
  marketRatePercent: "",
  proceeds: "",
  conversionPeriod: "",
  shareCapital: "",
};

/** Each filled field's problem, the conversion period after the periods too; an empty field is not yet an error. */
function issuesByField(inputs: BondPayableInputs): Map<BondPayableField, BondPayableFieldCode> {
  return new Map(
    bondPayableFieldIssues(inputs).flatMap(({ path: [field], code }) =>
      inputs[field] === "" ? [] : [[field, code] as const],
    ),
  );
}

/**
 * FAMA-37 (D1077): seven fields calculated in the browser as they are typed, with the same core
 * function the `bondPayable` interpret scope runs on the server. `result` is the figures or the
 * refusal; it is undefined while a field is empty or wrong.
 */
export function useBondPayable() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-19` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-19" ? fa19Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-19") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateBondPayable(inputs);
  return {
    inputs,
    setField: (field: BondPayableField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(fa19Inputs),
    issues: issuesByField(inputs),
    result: calculated.status === "fieldIssues" ? undefined : calculated,
  };
}

export type BondPayableState = ReturnType<typeof useBondPayable>;
