import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateFixedAssetDepreciation,
  type FixedAssetDepreciationField,
  type FixedAssetDepreciationFieldCode,
  type FixedAssetDepreciationInputs,
  fixedAssetDepreciationFieldIssues,
} from "@erp/core/contracts/fixed-asset-depreciation";

/** Teaching sample FA-20 (FAMA-38), the same numbers as `@erp/core/textbook` `fa20Inputs`. */
export const fa20Inputs: FixedAssetDepreciationInputs = {
  cost: "100000.00",
  residualValue: "4000.00",
  usefulLifeYears: "5",
  method: "doubleDeclining",
};
const blankInputs: FixedAssetDepreciationInputs = {
  cost: "",
  residualValue: "",
  usefulLifeYears: "",
  method: "straightLine",
};

type Issues = Map<FixedAssetDepreciationField, FixedAssetDepreciationFieldCode>;

/** Each filled field's problem, the residual value against the cost too; an empty field is not yet an error. */
function issuesByField(inputs: FixedAssetDepreciationInputs): Issues {
  return new Map(
    fixedAssetDepreciationFieldIssues(inputs).flatMap(({ path: [field], code }) =>
      inputs[field] === "" ? [] : [[field, code] as const],
    ),
  );
}

/**
 * FAMA-38 (D1086): three amounts and a method calculated in the browser as they are typed, with
 * the same core function the `fixedAssetDepreciation` interpret scope runs on the server.
 * `result` is undefined while a field is empty or wrong.
 */
export function useFixedAssetDepreciation() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-20` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-20" ? fa20Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-20") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateFixedAssetDepreciation(inputs);
  return {
    inputs,
    setField: (field: FixedAssetDepreciationField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(fa20Inputs),
    issues: issuesByField(inputs),
    result: calculated.status === "fieldIssues" ? undefined : calculated,
  };
}

export type FixedAssetDepreciationState = ReturnType<typeof useFixedAssetDepreciation>;
