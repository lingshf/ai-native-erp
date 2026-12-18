import type { AccountingPolicyChangeField } from "@erp/core/contracts/accounting-policy-change";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, fa36Form, issuesByField } from "./accounting-policy-change-form.ts";

const SAMPLE = "FA-36";

/**
 * FAMA-69 (D1271): FA-36's form, calculated in the browser as it is typed with the same core
 * function the `accountingPolicyChange` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the chosen practicability and the trimmed numbers
 * and is what ✦ sends. `result` is the figures, undefined while a field is empty or wrong; there
 * is no whole-set rule.
 */
export function useAccountingPolicyChange() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-36` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa36Form : emptyForm));
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    // The practicability comes from the select's own option values, which are never padded.
    set: (field: AccountingPolicyChangeField, value: string) =>
      setForm((current) => ({
        ...current,
        [field]: field === "practicable" ? value : value.trim(),
      })),
    loadSample: () => setForm(fa36Form),
  };
}

export type AccountingPolicyChangeState = ReturnType<typeof useAccountingPolicyChange>;
