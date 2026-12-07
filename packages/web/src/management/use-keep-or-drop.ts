import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateKeepOrDrop,
  type KeepOrDropField,
  type KeepOrDropInputs,
  type KeepOrDropIssueCode,
  keepOrDropFields,
} from "@erp/core/contracts/keep-or-drop";

/** Teaching sample MA-11 (FAMA-23), the same numbers as `@erp/core/textbook` `ma11KeepOrDrop.inputs`. */
export const ma11Inputs: KeepOrDropInputs = {
  revenue: "420000.00",
  variableCost: "273437.50",
  avoidableFixedCost: "96000.00",
  allocatedFixedCost: "75000.00",
  alternativeIncome: "0.00",
  otherProductsProfit: "186000.00",
};
const blankInputs = Object.fromEntries(
  keepOrDropFields.map((field) => [field, ""]),
) as KeepOrDropInputs;

/**
 * FAMA-23 (D980): six fixed fields, calculated in the browser as they are typed with the same core
 * function the `keepOrDrop` interpret scope runs on the server. Every issue names its field, so each
 * is shown beside it; an empty field is not yet an error. Numbers are kept without surrounding spaces.
 */
export function useKeepOrDrop() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-11` is the first state, so the page
  // shows the sample from its first render; the effect below only takes `sample` out of the address.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "MA-11" ? ma11Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-11") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateKeepOrDrop(inputs);
  const issues = calculated.status === "invalid" ? calculated.issues : [];
  return {
    inputs,
    setField: (field: KeepOrDropField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(ma11Inputs),
    issues: new Map<KeepOrDropField, KeepOrDropIssueCode>(
      issues.flatMap(({ field, code }) => (inputs[field] === "" ? [] : [[field, code] as const])),
    ),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type KeepOrDropState = ReturnType<typeof useKeepOrDrop>;
