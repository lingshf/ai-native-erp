import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BAD_DEBT_ALLOWANCE_MAX_BUCKETS,
  type BadDebtAllowanceField,
  type BadDebtAllowanceInputs,
  type BadDebtAllowanceIssue,
  type BadDebtAllowanceIssueCode,
  type BadDebtBucket,
  calculateBadDebtAllowance,
} from "@erp/core/contracts/bad-debt-allowance";

/** Teaching sample FA-7 (FAMA-18), the same numbers as `@erp/core/textbook` `fa7BadDebtAllowance.inputs`. */
export const fa7Inputs: BadDebtAllowanceInputs = {
  buckets: [
    { label: "未逾期", balance: "180000.00", rate: "1.50" },
    { label: "逾期 1–30 天", balance: "64250.00", rate: "3.00" },
    { label: "逾期 31–90 天", balance: "23333.40", rate: "7.50" },
    { label: "逾期 91–180 天", balance: "9876.55", rate: "20.00" },
    { label: "逾期 180 天以上", balance: "4117.70", rate: "45.00" },
  ],
  existingAllowance: "6800.00",
};
const blankBucket: BadDebtBucket = { label: "", balance: "", rate: "" };
const blankInputs: BadDebtAllowanceInputs = { buckets: [blankBucket], existingAllowance: "" };

/** Where an issue is shown: a bucket's field (`2-rate`), the existing allowance or the bucket count. */
export const issueSpot = (field?: BadDebtAllowanceField, row?: number) =>
  row === undefined ? (field ?? "buckets") : `${row}-${field}`;

function typedValue(inputs: BadDebtAllowanceInputs, { row, field }: BadDebtAllowanceIssue) {
  if (field === undefined) return "-";
  if (row === undefined) return inputs.existingAllowance;
  return inputs.buckets[row - 1]?.[field as keyof BadDebtBucket] ?? "";
}

/** Each issue by its spot; an empty field is not yet an error, so its issue is left out. */
function issuesBySpot(inputs: BadDebtAllowanceInputs, issues: readonly BadDebtAllowanceIssue[]) {
  return new Map<string, BadDebtAllowanceIssueCode>(
    issues.flatMap((issue) =>
      typedValue(inputs, issue) === "" ? [] : [[issueSpot(issue.field, issue.row), issue.code]],
    ),
  );
}

/**
 * FAMA-18 (D944): 1..8 ageing buckets and the allowance before adjustment, calculated in the
 * browser as they are typed with the same core function the `badDebtAllowance` interpret scope
 * runs on the server. Numbers are kept without surrounding spaces, a bucket's name as typed.
 */
export function useBadDebtAllowance() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-16 (D962): the deep link `?sample=FA-7` is the first state, as on FA-6
  // (FLAKE-15), so it is never written over what the user has typed. The effect only takes it out of
  // the address. Kept in this chunk: a shared hook costs a chunk on every page (bundle budget).
  const [inputs, setInputs] = useState<BadDebtAllowanceInputs>(() =>
    params.get("sample") === "FA-7" ? fa7Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-7") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const setBuckets = (change: (buckets: readonly BadDebtBucket[]) => readonly BadDebtBucket[]) =>
    setInputs((current) => ({ ...current, buckets: change(current.buckets) }));
  const calculated = calculateBadDebtAllowance(inputs);
  return {
    inputs,
    setExisting: (value: string) =>
      setInputs((current) => ({ ...current, existingAllowance: value.trim() })),
    setBucket: (index: number, field: keyof BadDebtBucket, value: string) =>
      setBuckets((buckets) =>
        buckets.map((bucket, at) =>
          at === index ? { ...bucket, [field]: field === "label" ? value : value.trim() } : bucket,
        ),
      ),
    canAdd: inputs.buckets.length < BAD_DEBT_ALLOWANCE_MAX_BUCKETS,
    addBucket: () => setBuckets((buckets) => [...buckets, blankBucket]),
    removeBucket: (index: number) =>
      setBuckets((buckets) => buckets.filter((_bucket, at) => at !== index)),
    loadSample: () => setInputs(fa7Inputs),
    issues: issuesBySpot(inputs, calculated.status === "invalid" ? calculated.issues : []),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type BadDebtAllowanceState = ReturnType<typeof useBadDebtAllowance>;
