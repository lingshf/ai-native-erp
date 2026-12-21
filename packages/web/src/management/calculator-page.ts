// Backlog 24 (D1298): what the calculator pages share around their form; new calculator pages use
// these instead of copying them. The build copies this module into each page's chunk (CHUNK-01).
import { type Dispatch, type SetStateAction, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { PageText } from "./page-text.ts";

type FieldState<F extends string> = {
  codes: ReadonlyMap<F, unknown>;
  issues: ReadonlyMap<F, unknown>;
};
type ReasonKey<P extends string, F extends string> =
  | `${P}.${F}`
  | `${P}.fixField`
  | `${P}.missingField`;

/**
 * D1280 ②: name the first marked field in Tab order, else the first empty one. Called only with no
 * result, when the core always reports a field, so `codes` is never empty.
 */
export function firstFieldReason<P extends string, F extends string>(
  { codes, issues }: FieldState<F>,
  t: PageText<NoInfer<ReasonKey<P, F>>>,
  prefix: P,
): string {
  const [marked] = issues.keys();
  if (marked) return t(`${prefix}.fixField`, { field: t(`${prefix}.${marked}`) });
  const [missing] = codes.keys();
  return t(`${prefix}.missingField`, { field: t(`${prefix}.${missing}`) });
}

/**
 * FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=<sample>` is the form's first state, and
 * the parameter then leaves the URL without a history entry.
 */
export function useSampleDeepLink<T>(
  sample: string,
  sampleForm: T,
  emptyForm: T,
): [T, Dispatch<SetStateAction<T>>] {
  const [params, setParams] = useSearchParams();
  const state = useState(() => (params.get("sample") === sample ? sampleForm : emptyForm));
  useEffect(() => {
    if (params.get("sample") !== sample) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams, sample]);
  return state;
}
