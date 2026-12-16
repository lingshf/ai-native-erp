import type { SubsequentEventsField } from "@erp/core/contracts/subsequent-events";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, fa34Form, issuesByField } from "./subsequent-events-form.ts";

const SAMPLE = "FA-34";

/**
 * FAMA-66 (D1261): FA-34's form, calculated in the browser as it is typed with the same core
 * function the `subsequentEvents` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the chosen condition and the trimmed numbers and is what ✦
 * sends. `result` is the figures, undefined while a field is empty or wrong; there is no
 * whole-set rule.
 */
export function useSubsequentEvents() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-34` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa34Form : emptyForm));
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
    // The condition comes from the select's own option values, which are never padded.
    set: (field: SubsequentEventsField, value: string) =>
      setForm((current) => ({
        ...current,
        [field]: field === "conditionExisted" ? value : value.trim(),
      })),
    loadSample: () => setForm(fa34Form),
  };
}

export type SubsequentEventsState = ReturnType<typeof useSubsequentEvents>;
