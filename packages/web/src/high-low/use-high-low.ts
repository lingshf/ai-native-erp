import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  blankRow,
  businessKey,
  coreInput,
  emptyForm,
  type HighLowForm,
  issuesByPath,
  ma21Form,
  type PeriodRow,
  rowBounds,
  type UnkeyedForm,
  wireInput,
} from "./high-low-form.ts";

export { businessKey, wireInput };

const SAMPLE = "MA-21";
type Setter = (change: (form: HighLowForm) => HighLowForm) => void;

/**
 * The periods' editor: whether a period can be added or removed, and the changes. Adding and
 * removing return the position of the row that takes the focus afterwards — the new row, or the
 * one before the removed row (the new first row when the first is removed) — and undefined when
 * nothing changed (S60 rule 24, D1166 operations 1–2).
 */
function periodEditor(form: HighLowForm, setForm: Setter, nextId: () => number) {
  const { rows } = form;
  const update = (change: (rows: readonly PeriodRow[]) => readonly PeriodRow[]) =>
    setForm((f) => ({ ...f, rows: change(f.rows) }));
  return {
    rows,
    canAdd: rows.length < rowBounds.max,
    canRemove: rows.length > rowBounds.min,
    set: (rowId: number, field: "activity" | "cost", value: string) =>
      update((all) =>
        all.map((row) => (row.id === rowId ? { ...row, [field]: value.trim() } : row)),
      ),
    add: () => {
      if (rows.length >= rowBounds.max) return undefined;
      const row = { ...blankRow, id: nextId() };
      update((all) => [...all, row]);
      return rows.length;
    },
    remove: (index: number) => {
      if (rows.length <= rowBounds.min) return undefined;
      update((all) => all.filter((_, i) => i !== index));
      return Math.max(index - 1, 0);
    },
  };
}

/**
 * FAMA-51 (D1166): MA-21's form, calculated in the browser as it is typed with the same core
 * function the `highLow` scope runs on the server — once per render, here, the result's owner
 * (S62 rule 30). `result` is undefined while a field is empty or wrong and `tie` holds the tied
 * rows; `issues` names the filled fields' problems by path.
 */
export function useHighLow() {
  const [params, setParams] = useSearchParams();
  const lastId = useRef(0);
  const keyed = (form: UnkeyedForm): HighLowForm => ({
    ...form,
    rows: form.rows.map((row) => ({ ...row, id: lastId.current++ })),
  });
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-21` is the first state.
  const [form, setForm] = useState(() =>
    keyed(params.get("sample") === SAMPLE ? ma21Form : emptyForm),
  );
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const input = coreInput(form);
  const { calculated, issues } = issuesByPath(input);
  return {
    form,
    input,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    tie: calculated.status === "tie" ? calculated : undefined,
    setForecast: (value: string) => setForm((f) => ({ ...f, forecast: value.trim() })),
    periods: periodEditor(form, setForm, () => lastId.current++),
    loadSample: () => setForm(keyed(ma21Form)),
  };
}

export type HighLowState = ReturnType<typeof useHighLow>;
