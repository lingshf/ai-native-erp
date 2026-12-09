import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateVariableCosting,
  type VariableCostingField,
  type VariableCostingFieldCode,
  type VariableCostingInputs,
  variableCostingFieldIssues,
} from "@erp/core/contracts/variable-costing";

/** Teaching sample MA-16 (FAMA-39), the same numbers as `@erp/core/textbook` `ma16Inputs`. */
export const ma16Inputs: VariableCostingInputs = {
  unitPrice: "50.00",
  unitVariableProductionCost: "20.00",
  fixedManufacturingOverhead: "120000.00",
  unitVariableSellingAdmin: "3.00",
  fixedSellingAdmin: "40000.00",
  beginningUnits: "0",
  beginningFixedOverheadPerUnit: "0.00",
  productionUnits: "10000",
  salesUnits: "8000",
};
const blankInputs: VariableCostingInputs = {
  unitPrice: "",
  unitVariableProductionCost: "",
  fixedManufacturingOverhead: "",
  unitVariableSellingAdmin: "",
  fixedSellingAdmin: "",
  beginningUnits: "",
  beginningFixedOverheadPerUnit: "",
  productionUnits: "",
  salesUnits: "",
};

type Issues = Map<VariableCostingField, VariableCostingFieldCode>;

/** Each filled field's problem, the cross-field ones too; an empty field is not yet an error. */
function issuesByField(inputs: VariableCostingInputs): Issues {
  return new Map(
    variableCostingFieldIssues(inputs).flatMap(({ path: [field], code }) =>
      inputs[field] === "" ? [] : [[field, code] as const],
    ),
  );
}

/**
 * FAMA-39 (D1090): nine inputs calculated in the browser as they are typed, with the same core
 * function the `variableCosting` interpret scope runs on the server. `result` is undefined while a
 * field is empty or wrong. `stale` is the state table's last row: the inputs changed after ✦ was
 * pressed, so the answer that panel gave no longer fits the results shown.
 */
export function useVariableCosting() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-16` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "MA-16" ? ma16Inputs : blankInputs,
  );
  const [explained, setExplained] = useState<string>();
  useEffect(() => {
    if (params.get("sample") !== "MA-16") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateVariableCosting(inputs);
  const key = JSON.stringify(inputs);
  const result = calculated.status === "fieldIssues" ? undefined : calculated;
  return {
    inputs,
    key,
    setField: (field: VariableCostingField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(ma16Inputs),
    markExplained: () => setExplained(key),
    issues: issuesByField(inputs),
    result,
    stale: result !== undefined && explained !== undefined && explained !== key,
  };
}

export type VariableCostingState = ReturnType<typeof useVariableCosting>;
