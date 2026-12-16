import type { ErrorCorrectionField } from "@erp/core/contracts/error-correction";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, fa35Form, issuesByField } from "./error-correction-form.ts";

const SAMPLE = "FA-35";

/**
 * FAMA-67 (D1263): FA-35's form, calculated in the browser as it is typed with the same core
 * function the `errorCorrection` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the chosen materiality and the trimmed numbers and is what ✦
 * sends. `result` is the figures, undefined while a field is empty or wrong; there is no
 * whole-set rule.
 */
export function useErrorCorrection() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-35` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa35Form : emptyForm));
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
    // The materiality comes from the select's own option values, which are never padded.
    set: (field: ErrorCorrectionField, value: string) =>
      setForm((current) => ({
        ...current,
        [field]: field === "material" ? value : value.trim(),
      })),
    loadSample: () => setForm(fa35Form),
  };
}

export type ErrorCorrectionState = ReturnType<typeof useErrorCorrection>;
