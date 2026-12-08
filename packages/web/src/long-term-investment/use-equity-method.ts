import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateEquityMethod,
  type EquityMethodField,
  type EquityMethodFieldCode,
  type EquityMethodInputs,
  equityMethodAcquisition,
  equityMethodFieldIssue,
  equityMethodFields,
} from "@erp/core/contracts/equity-method";

/** Teaching sample FA-12 (FAMA-30), the same numbers as `@erp/core/textbook` `fa12EquityMethod.inputs`. */
export const fa12Inputs: EquityMethodInputs = {
  cost: "3000000.00",
  investeeFairNetAssets: "12000000.00",
  ownershipPercent: "30.00",
  investeeNetIncome: "2000000.00",
  investeeOci: "500000.00",
  investeeDividends: "800000.00",
};
const blankInputs: EquityMethodInputs = {
  cost: "",
  investeeFairNetAssets: "",
  ownershipPercent: "",
  investeeNetIncome: "",
  investeeOci: "",
  investeeDividends: "",
};

/** Each typed field's problem; an empty field is not yet an error, the result simply waits for it. */
function issuesByField(inputs: EquityMethodInputs): Map<EquityMethodField, EquityMethodFieldCode> {
  return new Map(
    equityMethodFields.flatMap((field) => {
      const code = inputs[field] === "" ? undefined : equityMethodFieldIssue(field, inputs[field]);
      return code ? [[field, code] as const] : [];
    }),
  );
}

/**
 * FAMA-30 (D1042): six fields calculated in the browser as they are typed, with the same core
 * function the `equityMethod` interpret scope runs on the server.
 */
export function useEquityMethod() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-12` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-12" ? fa12Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-12") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateEquityMethod(inputs);
  // The whole-set rule is the only `invalid` with an empty path; field problems name their field.
  const outOfRange =
    calculated.status === "invalid" && calculated.issues.every(({ path }) => path.length === 0);
  return {
    inputs,
    setField: (field: EquityMethodField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(fa12Inputs),
    issues: issuesByField(inputs),
    acquisition: equityMethodAcquisition(inputs),
    outOfRange,
    result: calculated.status === "ok" ? calculated : undefined,
  };
}

export type EquityMethodState = ReturnType<typeof useEquityMethod>;
