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

/** The calculation, undefined while a field is empty or wrong. */
function resultOf(inputs: FixedAssetDepreciationInputs) {
  const calculated = calculateFixedAssetDepreciation(inputs);
  return calculated.status === "fieldIssues" ? undefined : calculated;
}

const onlyRequired = (issues: Issues) => [...issues.values()].every((code) => code === "required");

/**
 * The yearly methods side by side while units of production waits for its units: the comparison
 * stays in view (state table, "工作量法、未填").
 */
function comparisonOf(form: Form, issues: Issues) {
  if (form.method !== "unitsOfProduction" || !onlyRequired(issues)) return undefined;
  return resultOf(inputsOf({ ...form, method: "straightLine" }));
}

/**
 * FAMA-38 (D1086): three amounts and a method (FAMA-40: and the units) calculated in the browser
 * as they are typed, with the same core function the `fixedAssetDepreciation` interpret scope runs on the server.
 * `result` is undefined while a field is empty or wrong. Switching from a valid units of production
 * back to a yearly method keeps ✦ on the answered inputs and marks the result changed (state table,
 * "切回按年方法") until a new answer arrives; any other edit starts ✦ afresh.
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
  // The units of production inputs ✦ still stands for, and whether no new answer has come since.
  const [kept, setKept] = useState<FixedAssetDepreciationInputs>();
  const [changed, setChanged] = useState(false);
  // The results section, always mounted: set by this render's `results` ref, which React calls on
  // every commit as it is a new function each render.
  let section: HTMLElement | undefined;
  const inputs = inputsOf(form);
  const result = resultOf(inputs);
  const issues = issuesByField(inputs);
  function setField(field: FixedAssetDepreciationField, value: string) {
    // A method chosen while units of production is shown leaves it: a checked radio sends no change.
    const back = field === "method" && result?.method === "unitsOfProduction";
    // Leaving the inputs ✦ stands for, or back again to the units ones it kept, whose panel may hold
    // a yearly answer by now: the result changed under ✦.
    const leaving = back || kept?.method === value;
    // D1099: a request still out was for the inputs just left; cancel it (the panel's own cancel,
    // D1094) so its late answer can neither show nor clear the notice.
    if (leaving)
      (section as HTMLElement).querySelector<HTMLElement>("[aria-busy] .btn-secondary")?.click();
    setKept(back ? inputs : undefined);
    setChanged(leaving);
    setForm((current) => ({ ...current, [field]: value.trim() }));
  }
  return {
    form,
    inputs,
    setField,
    loadSample: () => {
      setKept(undefined);
      setChanged(false);
      setForm({ ...fa20Inputs, ...noUnits });
    },
    issues,
    /** Some field is wrong, not merely a units field still empty. */
    hasProblems: !onlyRequired(issues),
    result,
    comparison: comparisonOf(form, issues),
    /** What ✦ last stood for: the units of production inputs just left, or the current ones. */
    explained: kept ?? inputs,
    /** Whether the result changed under ✦ and no new answer has come yet. */
    changed,
    /**
     * The results' ref. The shared panel (not changed, D1094) is `aria-busy` while a request is out
     * and drops its old answer, its only `article`, when one starts; so an answer there when it
     * stops being busy is a new one, wherever focus is: the notice goes, the panel stays. A failure
     * leaves no answer, so the notice stays.
     */
    results: (node: HTMLElement) => {
      section = node;
      const observer = new MutationObserver(
        () => node.querySelector("article") && setChanged(false),
      );
      observer.observe(node, { subtree: true, attributeFilter: ["aria-busy"] });
      return () => observer.disconnect();
    },
  };
}

export type FixedAssetDepreciationState = ReturnType<typeof useFixedAssetDepreciation>;
