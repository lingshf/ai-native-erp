import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateFixedAssetDepreciation,
  type FixedAssetDepreciationField,
  type FixedAssetDepreciationFieldCode,
  type FixedAssetDepreciationInputs,
  fixedAssetDepreciationFieldIssues,
  unitsFields,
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

/** The page never sends units with another method, so `not_applicable` cannot reach it. */
export type PageFieldCode = Exclude<FixedAssetDepreciationFieldCode, "not_applicable">;
type Issues = Map<FixedAssetDepreciationField, PageFieldCode>;
/** Every field as typed, the units kept while another method is chosen (FAMA-40 state table). */
type Form = Required<FixedAssetDepreciationInputs>;
const noUnits = { totalUnits: "", priorUnits: "", periodUnits: "" };

/**
 * FAMA-40 (D1091): what is calculated and sent. The units only with units of production, and an
 * empty one left out so core says `required`.
 */
function inputsOf({ totalUnits, priorUnits, periodUnits, ...yearly }: Form) {
  if (yearly.method !== "unitsOfProduction") return yearly;
  const units = { totalUnits, priorUnits, periodUnits };
  return {
    ...yearly,
    ...Object.fromEntries(
      unitsFields.flatMap((field) => (units[field] ? [[field, units[field]]] : [])),
    ),
  } as FixedAssetDepreciationInputs;
}

/**
 * Each filled field's problem, the residual value against the cost too; an empty yearly field is
 * not yet an error, an empty units field is `required`.
 */
function issuesByField(inputs: FixedAssetDepreciationInputs): Issues {
  return new Map(
    fixedAssetDepreciationFieldIssues(inputs).flatMap(({ path: [field], code }) =>
      inputs[field] === "" || code === "not_applicable" ? [] : [[field, code] as const],
    ),
  );
}

const onlyRequired = (issues: Issues) => [...issues.values()].every((code) => code === "required");

/**
 * The yearly methods side by side while units of production waits for its units: the comparison
 * stays in view (state table, "工作量法、未填").
 */
function comparisonOf(inputs: FixedAssetDepreciationInputs, issues: Issues) {
  if (inputs.method !== "unitsOfProduction" || !onlyRequired(issues)) return undefined;
  const { cost, residualValue, usefulLifeYears } = inputs;
  const yearly = calculateFixedAssetDepreciation({
    cost,
    residualValue,
    usefulLifeYears,
    method: "straightLine",
  });
  return yearly.status === "fieldIssues" ? undefined : yearly;
}

/**
 * FAMA-38 (D1086): three amounts and a method (FAMA-40: and the units) calculated in the browser as they are typed, with
 * the same core function the `fixedAssetDepreciation` interpret scope runs on the server.
 * `result` is undefined while a field is empty or wrong.
 */
export function useFixedAssetDepreciation() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-20` is the first state.
  const [form, setForm] = useState<Form>(() => ({
    ...(params.get("sample") === "FA-20" ? fa20Inputs : blankInputs),
    ...noUnits,
  }));
  useEffect(() => {
    if (params.get("sample") !== "FA-20") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const inputs = inputsOf(form);
  const calculated = calculateFixedAssetDepreciation(inputs);
  const issues = issuesByField(inputs);
  return {
    form,
    inputs,
    setField: (field: FixedAssetDepreciationField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm({ ...fa20Inputs, ...noUnits }),
    issues,
    /** Some field is wrong, not merely a units field still empty. */
    hasProblems: !onlyRequired(issues),
    result: calculated.status === "fieldIssues" ? undefined : calculated,
    comparison: comparisonOf(inputs, issues),
  };
}

export type FixedAssetDepreciationState = ReturnType<typeof useFixedAssetDepreciation>;
