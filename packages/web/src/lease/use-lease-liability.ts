import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateLeaseLiability,
  type LeaseLiabilityField,
  type LeaseLiabilityFieldCode,
  type LeaseLiabilityInputs,
  leaseLiabilityFieldIssue,
  leaseLiabilityFields,
  leaseUnpaidPeriods,
} from "@erp/core/contracts/lease-liability";

/** Teaching sample FA-14 (FAMA-32), the same numbers as `@erp/core/textbook` `fa14LeaseLiability.inputs`. */
export const fa14Inputs: LeaseLiabilityInputs = {
  payment: "100000.00",
  periods: "5",
  ratePercent: "5.00",
  timing: "end",
  initialDirectCosts: "10000.00",
};
const blankInputs: LeaseLiabilityInputs = {
  payment: "",
  periods: "",
  ratePercent: "",
  timing: "",
  initialDirectCosts: "",
};
const typedFields = leaseLiabilityFields.filter((field) => field !== "timing");

/**
 * Each field's problem. An empty typed field is not yet an error; the unchosen timing becomes one
 * once every typed field is filled and valid, since only it then holds the result back (D1047).
 */
function issuesByField(
  inputs: LeaseLiabilityInputs,
): Map<LeaseLiabilityField, LeaseLiabilityFieldCode> {
  const issues = new Map(
    typedFields.flatMap((field): (readonly [LeaseLiabilityField, LeaseLiabilityFieldCode])[] => {
      const code =
        inputs[field] === "" ? undefined : leaseLiabilityFieldIssue(field, inputs[field]);
      return code ? [[field, code] as const] : [];
    }),
  );
  const typedReady = typedFields.every((field) => inputs[field] !== "") && issues.size === 0;
  const timing = leaseLiabilityFieldIssue("timing", inputs.timing);
  if (timing && typedReady) issues.set("timing", timing);
  return issues;
}

/**
 * FAMA-32 (D1047): five fields calculated in the browser as they are typed, with the same core
 * function the `leaseLiability` interpret scope runs on the server.
 */
export function useLeaseLiability() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-14` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-14" ? fa14Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-14") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateLeaseLiability(inputs);
  return {
    inputs,
    setField: (field: LeaseLiabilityField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(fa14Inputs),
    issues: issuesByField(inputs),
    unpaidPeriods: leaseUnpaidPeriods(inputs),
    result: calculated.status === "ok" ? calculated : undefined,
  };
}

export type LeaseLiabilityState = ReturnType<typeof useLeaseLiability>;
