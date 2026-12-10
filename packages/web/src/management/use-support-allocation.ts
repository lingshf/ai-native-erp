import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateSupportAllocation,
  MAX_DEPARTMENTS,
  MIN_DEPARTMENTS,
  type SupportAllocationFieldCode,
  type SupportAllocationInput,
  supportAllocationBasis,
} from "@erp/core/contracts/support-allocation";

/** A support department as the page holds it: the core's fields plus a name and a React key. */
export interface ServiceRow {
  readonly id: number;
  readonly name: string;
  readonly cost: string;
  readonly toServices: readonly string[];
  readonly toProduction: readonly string[];
}
export interface ProductionRow {
  readonly id: number;
  readonly name: string;
}
export interface SupportForm {
  readonly services: readonly ServiceRow[];
  readonly production: readonly ProductionRow[];
}
export type ShareKind = "toServices" | "toProduction";
export type SampleNames = {
  readonly services: readonly string[];
  readonly production: readonly string[];
};

/** Teaching sample MA-17 (FAMA-42), the same numbers as `@erp/core/textbook` `ma17Inputs`. */
const ma17Rows = [
  { cost: "60000.00", toServices: ["", "20"], toProduction: ["50", "30"] },
  { cost: "40000.00", toServices: ["10", ""], toProduction: ["40", "50"] },
] as const;

/** The form without names: exactly what the core and the ✦ request receive (D1120). */
export const coreInput = (form: SupportForm): SupportAllocationInput => ({
  services: form.services.map(({ cost, toServices, toProduction }) => ({
    cost,
    toServices: [...toServices],
    toProduction: [...toProduction],
  })),
  productionCount: form.production.length,
});

const bigintAsText = (_key: string, value: unknown) =>
  typeof value === "bigint" ? `${value}` : value;

/**
 * The business key (S58 rule 11): the company and the input in cents and basis points, in input
 * order and without names, so "20" and "20.00" are one key. Input with field issues keys as typed.
 */
export function businessKey(company: string, input: SupportAllocationInput): string {
  const valid = calculateSupportAllocation(input).status === "ok";
  return `${company} ${JSON.stringify(valid ? supportAllocationBasis(input) : input, bigintAsText)}`;
}

/** Each filled field's problem by its path, e.g. `services.0.toProduction.1`; a row's own is `services.0`. */
function issuesByPath(input: SupportAllocationInput) {
  const calculated = calculateSupportAllocation(input);
  const issues = new Map<string, SupportAllocationFieldCode>();
  if (calculated.status === "ok") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(path.join("."), code);
  return { calculated, issues };
}

const without = <T>(values: readonly T[], index: number) => values.filter((_, i) => i !== index);
const swapped = <T>(values: readonly T[], index: number) =>
  values.map((value, i) => values[i === index ? index - 1 : i === index - 1 ? index : i] ?? value);

/** Every operation on the form; each keeps the slots matching the counts and own slots empty. */
const edits = {
  setService: (form: SupportForm, id: number, field: "name" | "cost", value: string) => ({
    ...form,
    services: form.services.map((row) =>
      row.id === id ? { ...row, [field]: field === "name" ? value : value.trim() } : row,
    ),
  }),
  setShare: (form: SupportForm, id: number, kind: ShareKind, index: number, value: string) => ({
    ...form,
    services: form.services.map((row) =>
      row.id === id
        ? { ...row, [kind]: row[kind].map((cell, i) => (i === index ? value.trim() : cell)) }
        : row,
    ),
  }),
  setProduction: (form: SupportForm, id: number, name: string) => ({
    ...form,
    production: form.production.map((row) => (row.id === id ? { ...row, name } : row)),
  }),
  addService: (form: SupportForm, row: ServiceRow) => ({
    ...form,
    services: [...form.services.map((r) => ({ ...r, toServices: [...r.toServices, ""] })), row],
  }),
  removeService: (form: SupportForm, index: number) => ({
    ...form,
    services: without(form.services, index).map((row) => ({
      ...row,
      toServices: without(row.toServices, index),
    })),
  }),
  /** Step-down order is input order: moving a row up also moves its column in every row. */
  moveUp: (form: SupportForm, index: number) => ({
    ...form,
    services: swapped(form.services, index).map((row) => ({
      ...row,
      toServices: swapped(row.toServices, index),
    })),
  }),
  addProduction: (form: SupportForm, row: ProductionRow) => ({
    services: form.services.map((r) => ({ ...r, toProduction: [...r.toProduction, ""] })),
    production: [...form.production, row],
  }),
  removeProduction: (form: SupportForm, index: number) => ({
    services: form.services.map((row) => ({
      ...row,
      toProduction: without(row.toProduction, index),
    })),
    production: without(form.production, index),
  }),
};

/**
 * FAMA-42 (D1120): MA-17's form, calculated in the browser as it is typed with the same core
 * function the `supportAllocation` scope runs on the server. `result` is undefined while a field
 * is empty or wrong; `issues` names only the filled fields and the rows that are wrong.
 */
export function useSupportAllocation(names: SampleNames) {
  const [params, setParams] = useSearchParams();
  const nextId = useRef(0);
  const id = () => nextId.current++;
  // A blank row's own slot is empty like every other cell, as the core expects.
  const blankService = (n: number, m: number): ServiceRow => ({
    id: id(),
    name: "",
    cost: "",
    toServices: Array.from({ length: n }, () => ""),
    toProduction: Array.from({ length: m }, () => ""),
  });
  const blank = (): SupportForm => ({
    services: [blankService(2, 2), blankService(2, 2)],
    production: [0, 1].map(() => ({ id: id(), name: "" })),
  });
  const sample = (): SupportForm => ({
    services: ma17Rows.map((row, i) => ({ ...row, id: id(), name: names.services[i] ?? "" })),
    production: names.production.map((name) => ({ id: id(), name })),
  });
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-17` is the first state.
  const [form, setForm] = useState<SupportForm>(() =>
    params.get("sample") === "MA-17" ? sample() : blank(),
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-17") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const input = coreInput(form);
  const { calculated, issues } = issuesByPath(input);
  const n = form.services.length;
  const m = form.production.length;
  return {
    form,
    input,
    issues,
    result: calculated.status === "ok" ? calculated : undefined,
    canAddService: n < MAX_DEPARTMENTS,
    canRemoveService: n > MIN_DEPARTMENTS,
    canAddProduction: m < MAX_DEPARTMENTS,
    canRemoveProduction: m > MIN_DEPARTMENTS,
    setService: (rowId: number, field: "name" | "cost", value: string) =>
      setForm((f) => edits.setService(f, rowId, field, value)),
    setShare: (rowId: number, kind: ShareKind, index: number, value: string) =>
      setForm((f) => edits.setShare(f, rowId, kind, index, value)),
    setProduction: (rowId: number, name: string) =>
      setForm((f) => edits.setProduction(f, rowId, name)),
    addService: () =>
      setForm((f) =>
        f.services.length < MAX_DEPARTMENTS
          ? edits.addService(f, blankService(f.services.length + 1, f.production.length))
          : f,
      ),
    removeService: (index: number) =>
      setForm((f) => (f.services.length > MIN_DEPARTMENTS ? edits.removeService(f, index) : f)),
    moveUp: (index: number) => setForm((f) => (index > 0 ? edits.moveUp(f, index) : f)),
    addProduction: () =>
      setForm((f) =>
        f.production.length < MAX_DEPARTMENTS ? edits.addProduction(f, { id: id(), name: "" }) : f,
      ),
    removeProduction: (index: number) =>
      setForm((f) =>
        f.production.length > MIN_DEPARTMENTS ? edits.removeProduction(f, index) : f,
      ),
    loadSample: () => setForm(sample()),
  };
}

export type SupportAllocationState = ReturnType<typeof useSupportAllocation>;
