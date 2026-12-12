import type {
  GovernmentGrantField,
  GovernmentGrantInput,
} from "@erp/core/contracts/government-grant";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { businessKey, emptyForm, fa26Form, issuesByField } from "./government-grant-form.ts";

export { businessKey };

const SAMPLE = "FA-26";

/**
 * FAMA-52 (D1173): FA-26's form, calculated in the browser as it is typed with the same core
 * function the `governmentGrant` scope runs on the server — once per render, here, the result's
 * owner (S62 rule 30). `result` is undefined while a field is empty or wrong; `issues` names the
 * filled fields' problems.
 */
export function useGovernmentGrant() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-26` is the first state.
  const [input, setInput] = useState(() =>
    params.get("sample") === SAMPLE ? fa26Form : emptyForm,
  );
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, issues } = issuesByField(input);
  return {
    input,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: GovernmentGrantField, value: string) =>
      setInput((current: GovernmentGrantInput) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInput(fa26Form),
  };
}

export type GovernmentGrantState = ReturnType<typeof useGovernmentGrant>;
