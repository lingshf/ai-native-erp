import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateMakeOrBuy,
  type MakeOrBuyField,
  type MakeOrBuyInputs,
  type MakeOrBuyIssueCode,
  makeOrBuyFields,
} from "@erp/core/contracts/make-or-buy";

/** Teaching sample MA-10 (FAMA-21), the same numbers as `@erp/core/textbook` `ma10MakeOrBuy.inputs`. */
export const ma10Inputs: MakeOrBuyInputs = {
  requiredUnits: "11000",
  directMaterials: "38.00",
  directLabor: "22.00",
  variableOverhead: "9.50",
  avoidableFixedCost: "84000.00",
  allocatedFixedCost: "156000.00",
  purchasePrice: "78.00",
  idleCapacityIncome: "30000.00",
};
const blankInputs = Object.fromEntries(
  makeOrBuyFields.map((field) => [field, ""]),
) as MakeOrBuyInputs;

/**
 * FAMA-21 (D959): eight fixed fields, calculated in the browser as they are typed with the same core
 * function the `makeOrBuy` interpret scope runs on the server. Every issue names its field, so each
 * is shown beside it; an empty field is not yet an error. Numbers are kept without surrounding spaces.
 */
export function useMakeOrBuy() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-10` is the first state, so the page
  // shows the sample from its first render; the effect below only takes `sample` out of the address.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "MA-10" ? ma10Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-10") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateMakeOrBuy(inputs);
  const issues = calculated.status === "invalid" ? calculated.issues : [];
  return {
    inputs,
    setField: (field: MakeOrBuyField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(ma10Inputs),
    issues: new Map<MakeOrBuyField, MakeOrBuyIssueCode>(
      issues.flatMap(({ field, code }) => (inputs[field] === "" ? [] : [[field, code] as const])),
    ),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type MakeOrBuyState = ReturnType<typeof useMakeOrBuy>;
