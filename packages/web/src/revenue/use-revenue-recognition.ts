import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateRevenueRecognition,
  MAX_OBLIGATIONS,
  type RevenueObligationInput,
  type RevenueRecognitionFieldCode,
  type RevenueRecognitionInput,
  revenueRecognitionBasis,
} from "@erp/core/contracts/revenue-recognition";

/** A row as the page holds it: the core's fields plus a name and a React key, both page-only. */
export type ObligationRow = RevenueObligationInput & { readonly id: number; readonly name: string };
export type ObligationField = "name" | "ssp" | "method" | "satisfied" | "progress";
export interface RevenueForm {
  readonly transactionPrice: string;
  readonly obligations: readonly ObligationRow[];
  readonly received: string;
}

/** Teaching sample FA-21 (FAMA-41), the same numbers as `@erp/core/textbook` `fa21Inputs`. */
const fa21Rows = [
  { ssp: "80000.00", method: "point", satisfied: true, progress: "" },
  { ssp: "10000.00", method: "over", satisfied: false, progress: "50" },
  { ssp: "30000.00", method: "over", satisfied: false, progress: "25" },
] as const satisfies readonly RevenueObligationInput[];

const blankRow: RevenueObligationInput = {
  ssp: "",
  method: "point",
  satisfied: false,
  progress: "",
};

/** The form without names: exactly what the core and the ✦ request receive (D1103). */
export const coreInput = (form: RevenueForm): RevenueRecognitionInput => ({
  transactionPrice: form.transactionPrice,
  obligations: form.obligations.map(({ ssp, method, satisfied, progress }) => ({
    ssp,
    method,
    satisfied,
    progress,
  })),
  received: form.received,
});

const bigintAsText = (_key: string, value: unknown) =>
  typeof value === "bigint" ? `${value}` : value;

/**
 * The business key (S57 rule 11): the company and the input in cents and basis points, in a fixed
 * order and without names, so "50" and "50.00" are one key. Input with field issues keys as typed.
 */
export function businessKey(company: string, input: RevenueRecognitionInput): string {
  const basis =
    calculateRevenueRecognition(input).status === "ok" ? revenueRecognitionBasis(input) : input;
  return `${company} ${JSON.stringify(basis, bigintAsText)}`;
}

/** Each filled field's problem by its path, e.g. `obligations.0.ssp`; an empty one is not shown. */
function issuesByPath(input: RevenueRecognitionInput) {
  const calculated = calculateRevenueRecognition(input);
  const issues = new Map<string, RevenueRecognitionFieldCode>();
  if (calculated.status === "ok") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(path.join("."), code);
  return { calculated, issues };
}

/** One field of a row as typed; the core reports a field that does not fit the method. */
function withField(row: ObligationRow, field: ObligationField, value: string | boolean) {
  const typed = typeof value === "string" && field !== "name" ? value.trim() : value;
  return { ...row, [field]: typed };
}

/**
 * FAMA-41 (D1103): FA-21's form, calculated in the browser as it is typed with the same core
 * function the `revenueRecognition` scope runs on the server. `result` is undefined while a field
 * is empty or wrong; `issues` names only the filled fields that are wrong.
 */
export function useRevenueRecognition(sampleNames: readonly string[]) {
  const [params, setParams] = useSearchParams();
  const nextId = useRef(0);
  const rowOf = (fields: RevenueObligationInput, name = ""): ObligationRow => ({
    ...fields,
    name,
    id: nextId.current++,
  });
  const sample = (): RevenueForm => ({
    transactionPrice: "100000.00",
    obligations: fa21Rows.map((fields, index) => rowOf(fields, sampleNames[index])),
    received: "90000.00",
  });
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-21` is the first state.
  const [form, setForm] = useState<RevenueForm>(() =>
    params.get("sample") === "FA-21"
      ? sample()
      : { transactionPrice: "", obligations: [rowOf(blankRow)], received: "" },
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-21") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const input = coreInput(form);
  const { calculated, issues } = issuesByPath(input);
  const update = (change: (rows: readonly ObligationRow[]) => readonly ObligationRow[]) =>
    setForm((current) => ({ ...current, obligations: change(current.obligations) }));
  return {
    form,
    input,
    issues,
    result: calculated.status === "ok" ? calculated : undefined,
    setAmount: (field: "transactionPrice" | "received", value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    setRow: (id: number, field: ObligationField, value: string | boolean) =>
      update((rows) => rows.map((row) => (row.id === id ? withField(row, field, value) : row))),
    addRow: () =>
      update((rows) => (rows.length < MAX_OBLIGATIONS ? [...rows, rowOf(blankRow)] : rows)),
    removeRow: (id: number) =>
      update((rows) => (rows.length > 1 ? rows.filter((row) => row.id !== id) : rows)),
    loadSample: () => setForm(sample()),
  };
}

export type RevenueRecognitionState = ReturnType<typeof useRevenueRecognition>;
