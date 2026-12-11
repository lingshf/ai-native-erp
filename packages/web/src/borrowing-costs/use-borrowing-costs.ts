import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  type BorrowingCostsForm,
  blankRows,
  businessKey,
  coreInput,
  emptyForm,
  fa25Form,
  type FormField,
  issuesByPath,
  type RowList,
  rowBounds,
  type UnkeyedForm,
} from "./borrowing-costs-form.ts";

export { businessKey };

const SAMPLE = "FA-25";
type RowOf<List extends RowList> = BorrowingCostsForm[List][number];
type RowField<List extends RowList> = Exclude<keyof RowOf<List>, "id">;

/**
 * One row list's editor: its rows, whether a row can be added or removed, and the changes.
 * Adding and removing return the position of the row that takes the focus afterwards — the new
 * row, or the one before the removed row (the new first row when the first is removed) —
 * and undefined when nothing changed or no row is left, so the focus goes to the add button
 * (S60 rule 24, D1149 operations 1–4).
 */
function rowEditor<List extends RowList>(
  list: List,
  form: BorrowingCostsForm,
  setForm: (change: (form: BorrowingCostsForm) => BorrowingCostsForm) => void,
  nextId: () => number,
) {
  const rows = form[list] as readonly RowOf<List>[];
  const { min, max } = rowBounds[list];
  const update = (change: (rows: readonly RowOf<List>[]) => readonly RowOf<List>[]) =>
    setForm((f) => ({ ...f, [list]: change(f[list] as readonly RowOf<List>[]) }));
  return {
    rows,
    canAdd: rows.length < max,
    canRemove: rows.length > min,
    set: (rowId: number, field: RowField<List>, value: string) =>
      update((all) =>
        all.map((row) => (row.id === rowId ? { ...row, [field]: value.trim() } : row)),
      ),
    add: () => {
      if (rows.length >= max) return undefined;
      const row = { ...blankRows[list], id: nextId() } as RowOf<List>;
      update((all) => [...all, row]);
      return rows.length;
    },
    remove: (index: number) => {
      if (rows.length <= min) return undefined;
      update((all) => all.filter((_, i) => i !== index));
      return rows.length > 1 ? Math.max(index - 1, 0) : undefined;
    },
  };
}

/**
 * FAMA-50 (D1149): FA-25's form, calculated in the browser as it is typed with the same core
 * function the `borrowingCosts` scope runs on the server — once per render, here, the result's
 * owner (S62 rule 30). `result` is undefined while a field is empty or wrong; `issues` names the
 * filled fields' problems by path.
 */
export function useBorrowingCosts() {
  const [params, setParams] = useSearchParams();
  const lastId = useRef(0);
  const nextId = () => lastId.current++;
  const withIds = <Row extends object>(rows: readonly Row[]) =>
    rows.map((row) => ({ ...row, id: nextId() }));
  const keyed = (form: UnkeyedForm): BorrowingCostsForm => ({
    ...form,
    general: withIds(form.general),
    expenditures: withIds(form.expenditures),
  });
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-25` is the first state.
  const [form, setForm] = useState(() =>
    keyed(params.get("sample") === SAMPLE ? fa25Form : emptyForm),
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
    result: calculated.status === "fieldIssues" ? undefined : calculated,
    setField: (field: FormField, value: string) =>
      setForm((f) => ({ ...f, [field]: value.trim() })),
    setAbnormal: (abnormal: boolean) => setForm((f) => ({ ...f, abnormal })),
    general: rowEditor("general", form, setForm, nextId),
    expenditures: rowEditor("expenditures", form, setForm, nextId),
    loadSample: () => setForm(keyed(fa25Form)),
  };
}

export type BorrowingCostsState = ReturnType<typeof useBorrowingCosts>;

/** Either list's editor as the row table uses it, by its column names. */
export interface RowEditorView {
  readonly rows: readonly { readonly id: number }[];
  readonly canAdd: boolean;
  readonly canRemove: boolean;
  set(rowId: number, field: string, value: string): void;
  /** The position the focus moves to; undefined for the add button. */
  add(): number | undefined;
  remove(index: number): number | undefined;
}
