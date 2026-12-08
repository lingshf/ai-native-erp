import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateFairValueInvestment,
  FAIR_VALUE_MAX_ROWS,
  type FairValueInvestmentAmountField,
  type FairValueInvestmentFieldCode,
  type FairValueInvestmentInputs,
  type FairValueInvestmentIssuePath,
  fairValueInvestmentFieldIssues,
} from "@erp/core/contracts/fair-value-investment";

/** Teaching sample FA-17 (FAMA-35), the same numbers as `@erp/core/textbook` `fa17FairValueInvestment.inputs`. */
export const fa17Inputs: FairValueInvestmentInputs = {
  purchasePrice: "500000.00",
  transactionCosts: "2000.00",
  fairValues: ["530000.00", "515000.00"],
  dividends: "12000.00",
  disposalPrice: "560000.00",
};
const blankInputs: FairValueInvestmentInputs = {
  purchasePrice: "",
  transactionCosts: "",
  fairValues: [],
  dividends: "",
  disposalPrice: "",
};

/** A field's key in the issue map: its name, or `fairValues.<index>` for one fair value. */
export const fairValueIssueKey = (path: FairValueInvestmentIssuePath) => path.join(".");

/** The value at an issue's path; an empty value is not yet an error. */
function valueAt(
  inputs: FairValueInvestmentInputs,
  path: FairValueInvestmentIssuePath,
): string | undefined {
  if (path[0] === "fairValues") return path.length === 2 ? inputs.fairValues[path[1]] : undefined;
  return inputs[path[0]];
}

/** Each filled field's problem, keyed by `fairValueIssueKey`. */
function issuesByField(inputs: FairValueInvestmentInputs) {
  return new Map<string, FairValueInvestmentFieldCode>(
    fairValueInvestmentFieldIssues(inputs)
      .filter(({ path }) => valueAt(inputs, path) !== "")
      .map(({ path, code }) => [fairValueIssueKey(path), code] as const),
  );
}

/** The deep link's sample, read once (FAMA-09 D880, FLAKE-15 D951). */
function useSampleLink() {
  const [params, setParams] = useSearchParams();
  const [linked] = useState(() => params.get("sample") === "FA-17");
  useEffect(() => {
    if (params.get("sample") !== "FA-17") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  return linked;
}

/**
 * FAMA-35 (D1068): five inputs calculated in the browser as they are typed, with the same core
 * function the `fairValueInvestment` interpret scope runs on the server. Periods are added and
 * removed only at the tail, so filled values stay. `result` is undefined while a field is empty or
 * wrong; any valid set calculates.
 */
export function useFairValueInvestment() {
  const linked = useSampleLink();
  const [inputs, setInputs] = useState(() => (linked ? fa17Inputs : blankInputs));
  const setFairValues = (change: (values: readonly string[]) => readonly string[]) =>
    setInputs((current) => ({ ...current, fairValues: change(current.fairValues) }));
  const calculated = calculateFairValueInvestment(inputs);
  return {
    inputs,
    setField: (field: FairValueInvestmentAmountField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    setFairValue: (index: number, value: string) =>
      setFairValues((values) => values.map((old, at) => (at === index ? value.trim() : old))),
    addPeriod: () =>
      setFairValues((values) => (values.length < FAIR_VALUE_MAX_ROWS ? [...values, ""] : values)),
    removePeriod: () => setFairValues((values) => values.slice(0, -1)),
    loadSample: () => setInputs(fa17Inputs),
    issues: issuesByField(inputs),
    result: "status" in calculated ? undefined : calculated,
  };
}

export type FairValueInvestmentState = ReturnType<typeof useFairValueInvestment>;
