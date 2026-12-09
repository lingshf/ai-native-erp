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
function inputsOf(form: Form): FixedAssetDepreciationInputs {
  const byUnits = form.method === "unitsOfProduction";
  return Object.fromEntries(
    Object.entries(form).filter(([field, value]) => !(field in noUnits) || (byUnits && value)),
  ) as Partial<Form> as FixedAssetDepreciationInputs;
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
function comparisonOf(form: Form, issues: Issues) {
  if (form.method !== "unitsOfProduction" || !onlyRequired(issues)) return undefined;
  const yearly = calculateFixedAssetDepreciation(inputsOf({ ...form, method: "straightLine" }));
  return yearly.status === "fieldIssues" ? undefined : yearly;
}

/**
 * FAMA-38 (D1086): three amounts and a method (FAMA-40: and the units) calculated in the browser
 * as they are typed, with the same core function the `fixedAssetDepreciation` interpret scope runs on the server.
 * `result` is undefined while a field is empty or wrong. Switching from a valid units of production
 * back to a yearly method keeps ✦ on the answered inputs and marks the result changed (state table,
 * "切回按年方法"); any other edit starts ✦ afresh.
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
  const [answered, setAnswered] = useState<FixedAssetDepreciationInputs>();
  const inputs = inputsOf(form);
  const calculated = calculateFixedAssetDepreciation(inputs);
  const result = calculated.status === "fieldIssues" ? undefined : calculated;
  const issues = issuesByField(inputs);
  function setField(field: FixedAssetDepreciationField, value: string) {
    const back =
      field === "method" && value !== "unitsOfProduction" && result?.method === "unitsOfProduction";
    setAnswered(back ? inputs : undefined);
    setForm((current) => ({ ...current, [field]: value.trim() }));
  }
  return {
    form,
    inputs,
    setField,
    loadSample: () => {
      setAnswered(undefined);
      setForm({ ...fa20Inputs, ...noUnits });
    },
    issues,
    /** Some field is wrong, not merely a units field still empty. */
    hasProblems: !onlyRequired(issues),
    result,
    comparison: comparisonOf(form, issues),
    /** What ✦ last stood for: the units of production inputs just left, or the current ones. */
    explained: answered ?? inputs,
    resultChanged: answered !== undefined,
  };
}

export type FixedAssetDepreciationState = ReturnType<typeof useFixedAssetDepreciation>;
