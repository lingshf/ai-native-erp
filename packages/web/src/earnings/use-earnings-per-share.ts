import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  businessKey,
  blankRows,
  coreInput,
  type EarningsPerShareForm,
  fa23Form,
  type HeadField,
  issuesByPath,
  maxRows,
  type RowList,
} from "./earnings-per-share-form.ts";

export { businessKey };

const emptyForm: EarningsPerShareForm = {
  profit: "",
  preferredDividends: "",
  openingShares: "",
  changes: [],
  options: [],
  convertibles: [],
};

/** A typed number is trimmed; a month comes from its select as a number. */
const cleaned = (value: string | number) => (typeof value === "string" ? value.trim() : value);

/**
 * FAMA-46 (D1135): FA-23's form, calculated in the browser as it is typed with the same core
 * function the `earningsPerShare` scope runs on the server. `result` is undefined while a field
 * is empty or wrong; `issues` names only the filled fields and the change rows that are wrong.
 * Every list may be empty; a list at its maximum cannot add.
 */
export function useEarningsPerShare() {
  const [params, setParams] = useSearchParams();
  const nextId = useRef(0);
  const keyed = <Row extends object>(row: Row) => ({ ...row, id: nextId.current++ });
  const sample = (): EarningsPerShareForm => ({
    ...fa23Form,
    changes: fa23Form.changes.map(keyed),
    options: fa23Form.options.map(keyed),
    convertibles: fa23Form.convertibles.map(keyed),
  });
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-23` is the first state.
  const [form, setForm] = useState<EarningsPerShareForm>(() =>
    params.get("sample") === "FA-23" ? sample() : emptyForm,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-23") return;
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
    canAdd: (list: RowList) => form[list].length < maxRows[list],
    setHead: (field: HeadField, value: string) => setForm((f) => ({ ...f, [field]: value.trim() })),
    /** `field` is one of the list's fields, e.g. `averagePrice` of `options`. */
    setRow: (list: RowList, rowId: number, field: string, value: string | number) =>
      setForm((f) => ({
        ...f,
        [list]: f[list].map((row) =>
          row.id === rowId ? { ...row, [field]: cleaned(value) } : row,
        ),
      })),
    addRow: (list: RowList) =>
      setForm((f) =>
        f[list].length < maxRows[list] ? { ...f, [list]: [...f[list], keyed(blankRows[list])] } : f,
      ),
    removeRow: (list: RowList, index: number) =>
      setForm((f) => ({ ...f, [list]: f[list].filter((_, i) => i !== index) })),
    loadSample: () => setForm(sample()),
  };
}

export type EarningsPerShareState = ReturnType<typeof useEarningsPerShare>;
