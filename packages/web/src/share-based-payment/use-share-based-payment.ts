import type {
  ShareBasedPaymentInput,
  ShareBasedPaymentScalarField,
  ShareBasedPaymentYearField,
} from "@erp/core/contracts/share-based-payment";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  businessKey,
  emptyForm,
  fa29Form,
  issuesByField,
  withVestingYears,
} from "./share-based-payment-form.ts";

export { businessKey };

const SAMPLE = "FA-29";

/** The form with one year row's field typed. */
function withYear(
  form: ShareBasedPaymentInput,
  field: ShareBasedPaymentYearField,
  at: number,
  value: string,
): ShareBasedPaymentInput {
  return { ...form, [field]: form[field].map((old, index) => (index === at ? value : old)) };
}

/**
 * FAMA-58 (D1217): FA-29's form, calculated in the browser as it is typed with the same core
 * function the `shareBasedPayment` scope runs on the server — once per render, here, the result's
 * owner (S62 rule 30). The form holds the trimmed text, which is what ✦ sends. `result` is
 * undefined while a field is empty or wrong; `issues` names the fields' problems by `pathKey`.
 */
export function useShareBasedPayment() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-29` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa29Form : emptyForm));
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, issues } = issuesByField(form);
  return {
    form,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: ShareBasedPaymentScalarField, value: string) =>
      setForm((current) =>
        field === "vestingYears"
          ? withVestingYears(current, value)
          : { ...current, [field]: value.trim() },
      ),
    setYear: (field: ShareBasedPaymentYearField, at: number, value: string) =>
      setForm((current) => withYear(current, field, at, value.trim())),
    loadSample: () => setForm(fa29Form),
  };
}

export type ShareBasedPaymentState = ReturnType<typeof useShareBasedPayment>;
