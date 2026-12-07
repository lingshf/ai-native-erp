import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateProfitAppropriation,
  type ProfitAppropriationField,
  type ProfitAppropriationInputs,
  type ProfitAppropriationIssueCode,
} from "@erp/core/contracts/profit-appropriation";

/** Teaching sample FA-10 (FAMA-25), the same numbers as `@erp/core/textbook` `fa10ProfitAppropriation.inputs`. */
export const fa10Inputs: ProfitAppropriationInputs = {
  openingRetained: "-20000.00",
  netProfit: "150000.00",
  statutoryRate: "10",
  statutoryCapRatio: "50",
  statutoryReserveBalance: "180000.00",
  registeredCapital: "400000.00",
  discretionaryRate: "5",
  dividends: "60000.00",
};
/** An empty form keeps Chinese company law's 10% and 50% as a reference; the user may change them. */
const blankInputs: ProfitAppropriationInputs = {
  openingRetained: "",
  netProfit: "",
  statutoryRate: "10",
  statutoryCapRatio: "50",
  statutoryReserveBalance: "",
  registeredCapital: "",
  discretionaryRate: "",
  dividends: "",
};

/**
 * FAMA-25 (D994): eight fixed fields, calculated in the browser as they are typed with the same core
 * function the `profitAppropriation` interpret scope runs on the server. Every issue names its field,
 * the dividend rule included, so each is shown beside it; an empty field is not yet an error.
 */
export function useProfitAppropriation() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-10` is the first state; the effect
  // below only takes `sample` out of the address.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-10" ? fa10Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-10") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateProfitAppropriation(inputs);
  const issues = calculated.status === "invalid" ? calculated.issues : [];
  return {
    inputs,
    setField: (field: ProfitAppropriationField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(fa10Inputs),
    issues: new Map<ProfitAppropriationField, ProfitAppropriationIssueCode>(
      issues.flatMap(({ field, code }) => (inputs[field] === "" ? [] : [[field, code] as const])),
    ),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type ProfitAppropriationState = ReturnType<typeof useProfitAppropriation>;
