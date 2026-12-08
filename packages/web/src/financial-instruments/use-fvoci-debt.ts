import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  type DebtInvestmentField,
  debtInvestmentFieldIssue,
} from "@erp/core/contracts/debt-investment";
import {
  calculateFvociDebt,
  type FvociDebtFieldCode,
  type FvociDebtInputs,
  fvociDebtDisposalPeriodIssue,
  fvociDebtFieldIssues,
  type FvociDebtIssuePath,
} from "@erp/core/contracts/fvoci-debt";

/** Teaching sample FA-16 (FAMA-34), the same numbers as `@erp/core/textbook` `fa16FvociDebt.inputs`. */
export const fa16Inputs: FvociDebtInputs = {
  faceValue: "1250000.00",
  couponRatePercent: "4.72",
  periods: "5",
  price: "995000.00",
  transactionCosts: "5000.00",
  disposalPeriod: "3",
  fairValues: ["1050000.00", "1100000.00"],
  disposalPrice: "1150000.00",
};
const blankInputs: FvociDebtInputs = {
  faceValue: "",
  couponRatePercent: "",
  periods: "",
  price: "",
  transactionCosts: "",
  disposalPeriod: "",
  fairValues: [],
  disposalPrice: "",
};

/** A single-valued input: the five bond fields, the disposal period and the sale price. */
export type FvociDebtScalar = DebtInvestmentField | "disposalPeriod" | "disposalPrice";

/** A field's key in the issue map: its name, or `fairValues.<index>` for one fair value. */
export const issueKey = (path: FvociDebtIssuePath) => path.join(".");

/** The value at an issue's path; an empty value is not yet an error. */
function valueAt(inputs: FvociDebtInputs, path: FvociDebtIssuePath): string | undefined {
  if (path[0] === "fairValues") return path.length === 2 ? inputs.fairValues[path[1]] : undefined;
  return inputs[path[0]];
}

/** Each filled field's problem, keyed by `issueKey`. */
function issuesByField(inputs: FvociDebtInputs): Map<string, FvociDebtFieldCode> {
  return new Map(
    fvociDebtFieldIssues(inputs)
      .filter(({ path }) => valueAt(inputs, path) !== "")
      .map(({ path, code }) => [issueKey(path), code] as const),
  );
}

/**
 * D1059: once the number of periods and the disposal period d are valid, exactly d − 1 fair-value rows — the tail is cut when
 * d falls and blank rows are added when it rises; the filled ones stay. Otherwise unchanged.
 */
function withFairValueRows(inputs: FvociDebtInputs): FvociDebtInputs {
  const { disposalPeriod, periods, fairValues } = inputs;
  if (debtInvestmentFieldIssue("periods", periods)) return inputs;
  if (fvociDebtDisposalPeriodIssue(disposalPeriod, periods)) return inputs;
  const count = Number(disposalPeriod) - 1;
  if (fairValues.length === count) return inputs;
  const kept = fairValues.slice(0, count);
  return { ...inputs, fairValues: [...kept, ...Array<string>(count - kept.length).fill("")] };
}

/**
 * FAMA-34 (D1059): eight inputs calculated in the browser as they are typed, with the same core
 * function the `fvociDebt` interpret scope runs on the server. `result` is the figures or FIN-1's
 * refusal when no effective rate exists; it is undefined while a field is empty or wrong.
 */
export function useFvociDebt() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-16` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-16" ? fa16Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-16") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateFvociDebt(inputs);
  return {
    inputs,
    setField: (field: FvociDebtScalar, value: string) =>
      setInputs((current) => withFairValueRows({ ...current, [field]: value.trim() })),
    setFairValue: (index: number, value: string) =>
      setInputs((current) => ({
        ...current,
        fairValues: current.fairValues.map((old, at) => (at === index ? value.trim() : old)),
      })),
    loadSample: () => setInputs(fa16Inputs),
    issues: issuesByField(inputs),
    result: calculated.status === "fieldIssues" ? undefined : calculated,
  };
}

export type FvociDebtState = ReturnType<typeof useFvociDebt>;
