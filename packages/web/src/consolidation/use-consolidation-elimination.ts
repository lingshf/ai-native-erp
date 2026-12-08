import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  type ConsolidationEliminationField,
  type ConsolidationEliminationInputs,
  type ConsolidationFieldCode,
  type ConsolidationIssueCode,
  type ConsolidationSetCode,
  calculateConsolidationElimination,
  consolidationEliminationAcquisition,
  consolidationEliminationFieldIssue,
  consolidationEliminationFields,
} from "@erp/core/contracts/consolidation-elimination";

/** Teaching sample FA-13 (FAMA-31), the same numbers as `@erp/core/textbook` `fa13ConsolidationElimination.inputs`. */
export const fa13Inputs: ConsolidationEliminationInputs = {
  cost: "9000000.00",
  ownershipPercent: "80.00",
  subsidiaryOpeningEquity: "10000000.00",
  subsidiaryNetIncome: "1500000.00",
  subsidiaryDividends: "500000.00",
  parentOwnIncome: "3000000.00",
  intraSales: "1000000.00",
  intraCost: "700000.00",
  unsoldPercent: "40.00",
};
const blankInputs: ConsolidationEliminationInputs = {
  cost: "",
  ownershipPercent: "",
  subsidiaryOpeningEquity: "",
  subsidiaryNetIncome: "",
  subsidiaryDividends: "",
  parentOwnIncome: "",
  intraSales: "",
  intraCost: "",
  unsoldPercent: "",
};

/** Each typed field's problem; an empty field is not yet an error, the result simply waits for it. */
function issuesByField(
  inputs: ConsolidationEliminationInputs,
): Map<ConsolidationEliminationField, ConsolidationFieldCode> {
  return new Map(
    consolidationEliminationFields.flatMap((field) => {
      const code =
        inputs[field] === "" ? undefined : consolidationEliminationFieldIssue(field, inputs[field]);
      return code ? [[field, code] as const] : [];
    }),
  );
}

const setCodes: readonly ConsolidationIssueCode[] = [
  "bargain_purchase",
  "intra_sale_at_loss",
  "negative_subsidiary_equity",
] satisfies readonly ConsolidationSetCode[];
const isSetCode = (code: ConsolidationIssueCode): code is ConsolidationSetCode =>
  setCodes.includes(code);

/**
 * FAMA-31 (D1046): nine fields calculated in the browser as they are typed, with the same core
 * function the `consolidationElimination` interpret scope runs on the server.
 */
export function useConsolidationElimination() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-13` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-13" ? fa13Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-13") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateConsolidationElimination(inputs);
  // Field problems come first and alone; whole-set rules are checked only on well-formed inputs.
  const rules =
    calculated.status === "invalid"
      ? calculated.issues.map(({ code }) => code).filter(isSetCode)
      : [];
  return {
    inputs,
    setField: (field: ConsolidationEliminationField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(fa13Inputs),
    issues: issuesByField(inputs),
    // D1046: a refused set shows no figures at all, the initial measurement included.
    acquisition: rules.length > 0 ? undefined : consolidationEliminationAcquisition(inputs),
    rules,
    result: calculated.status === "ok" ? calculated : undefined,
  };
}

export type ConsolidationState = ReturnType<typeof useConsolidationElimination>;
