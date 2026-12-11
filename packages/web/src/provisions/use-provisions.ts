import type { ProvisionMode } from "@erp/core/contracts/provisions";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  blankOutcome,
  businessKey,
  coreInput,
  emptyForm,
  fa24Form,
  type FormField,
  issuesByPath,
  MAX_OUTCOMES,
  type OutcomeField,
  type ProvisionsForm,
} from "./provisions-form.ts";

export { businessKey };

const SAMPLE = "FA-24";

/**
 * FAMA-48 (D1141): FA-24's form, calculated in the browser as it is typed with the same core
 * function the `provisions` scope runs on the server. `result` is undefined while a field is
 * empty or wrong; `issues` names only the filled fields, the probabilities' sum and a range out
 * of order. There are 1 to 5 outcome rows. Adding a row returns its key and removing one returns
 * the key of the row that takes the focus, so the inputs can move the focus (S60 rule 24).
 */
export function useProvisions() {
  const [params, setParams] = useSearchParams();
  const nextId = useRef(0);
  const keyed = (row: typeof blankOutcome) => ({ ...row, id: nextId.current++ });
  const withKeys = (form: typeof emptyForm | typeof fa24Form): ProvisionsForm => ({
    ...form,
    outcomes: form.outcomes.map(keyed),
  });
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-24` is the first state.
  const [form, setForm] = useState<ProvisionsForm>(() =>
    withKeys(params.get("sample") === SAMPLE ? fa24Form : emptyForm),
  );
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const input = coreInput(form);
  const { calculated, issues } = issuesByPath(input);
  const rows = form.outcomes;
  return {
    form,
    input,
    issues,
    /** The figures, or a tie of the most likely outcome; undefined while a field is wrong. */
    result: calculated.status === "fieldIssues" ? undefined : calculated,
    canAdd: rows.length < MAX_OUTCOMES,
    canRemove: rows.length > 1,
    /** The other mode's rows or range are kept, so switching back restores them. */
    setMode: (mode: ProvisionMode) => setForm((f) => ({ ...f, mode })),
    setField: (field: FormField, value: string) =>
      setForm((f) => ({ ...f, [field]: value.trim() })),
    setOutcome: (rowId: number, field: OutcomeField, value: string) =>
      setForm((f) => ({
        ...f,
        outcomes: f.outcomes.map((row) =>
          row.id === rowId ? { ...row, [field]: value.trim() } : row,
        ),
      })),
    addRow: () => {
      if (rows.length >= MAX_OUTCOMES) return undefined;
      const row = keyed(blankOutcome);
      setForm((f) => ({ ...f, outcomes: [...f.outcomes, row] }));
      return row.id;
    },
    /** The row before the removed one takes the focus; the next one when the first is removed. */
    removeRow: (index: number) => {
      if (rows.length <= 1) return undefined;
      setForm((f) => ({ ...f, outcomes: f.outcomes.filter((_, i) => i !== index) }));
      return rows[index === 0 ? 1 : index - 1]?.id;
    },
    loadSample: () => setForm(withKeys(fa24Form)),
  };
}

export type ProvisionsState = ReturnType<typeof useProvisions>;
