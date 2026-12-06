import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateSpecialOrder,
  type SpecialOrderField,
  type SpecialOrderInputs,
  type SpecialOrderIssueCode,
  specialOrderFields,
} from "@erp/core/contracts/special-order";

/** Teaching sample MA-9 (FAMA-19), the same numbers as `@erp/core/textbook` `ma9SpecialOrder.inputs`. */
export const ma9Inputs: SpecialOrderInputs = {
  capacityUnits: "10000",
  regularUnits: "8500",
  regularPrice: "300.00",
  unitVariableCost: "180.00",
  fixedCost: "600000.00",
  orderUnits: "2100",
  orderPrice: "220.00",
  specificFixedCost: "15000.00",
};
const blankInputs = Object.fromEntries(
  specialOrderFields.map((field) => [field, ""]),
) as SpecialOrderInputs;

/**
 * FAMA-19 (D945): eight fixed fields, calculated in the browser as they are typed with the same core
 * function the `specialOrder` interpret scope runs on the server. Every issue names its field, the
 * whole-set rules included, so each is shown beside the field it is about; an empty field is not yet
 * an error. Numbers are kept without surrounding spaces.
 */
export function useSpecialOrder() {
  const [inputs, setInputs] = useState<SpecialOrderInputs>(blankInputs);
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880): the deep link `?sample=MA-9` loads the sample once and leaves the address.
  useEffect(() => {
    if (params.get("sample") !== "MA-9") return;
    params.delete("sample");
    setParams(params, { replace: true });
    setInputs(ma9Inputs);
  });
  const calculated = calculateSpecialOrder(inputs);
  const issues = calculated.status === "invalid" ? calculated.issues : [];
  return {
    inputs,
    setField: (field: SpecialOrderField, value: string) =>
      setInputs({ ...inputs, [field]: value.trim() }),
    loadSample: () => setInputs(ma9Inputs),
    issues: new Map<SpecialOrderField, SpecialOrderIssueCode>(
      issues.flatMap(({ field, code }) => (inputs[field] === "" ? [] : [[field, code] as const])),
    ),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type SpecialOrderState = ReturnType<typeof useSpecialOrder>;
