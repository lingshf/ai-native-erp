import {
  type DebtRestructuringField,
  type DebtRestructuringFieldCode,
  type DebtRestructuringInput,
  type DebtRestructuringMethod,
  calculateDebtRestructuring,
  debtRestructuringFieldIssues,
  debtRestructuringFields,
  hundredths,
} from "@erp/core/contracts/debt-restructuring";

// FAMA-59 (D1225): FA-30's form and what the page derives from it without React: the input the
// page sends, the business key and the issues by field. The form keeps both methods' fields so a
// value survives switching away and back; only the chosen method's fields ever leave the page.

/** Both methods' fields and the chosen method. */
export type DebtRestructuringForm = { readonly method: DebtRestructuringMethod } & Readonly<
  Record<DebtRestructuringField, string>
>;

/** A new page: the default method and every field empty. */
export const emptyForm: DebtRestructuringForm = {
  method: "asset",
  balance: "",
  allowance: "",
  fairValue: "",
  fees: "",
  inventoryCarrying: "",
  shares: "",
  parValue: "",
  sharePrice: "",
};

/** Teaching sample FA-30 (FAMA-59), the same numbers as `@erp/core/textbook` `fa30Inputs`. */
export const fa30Form: DebtRestructuringForm = {
  ...emptyForm,
  balance: "1000000.00",
  allowance: "100000.00",
  fairValue: "860000.00",
  fees: "10000.00",
  inventoryCarrying: "700000.00",
};

/** The chosen method's fields in Tab order. */
export const shownFields = (form: DebtRestructuringForm): readonly DebtRestructuringField[] =>
  debtRestructuringFields[form.method];

/** The core's input: the method and exactly its own fields, so hidden values never reach ✦. */
export function inputOf(form: DebtRestructuringForm): DebtRestructuringInput {
  const fields = Object.fromEntries(shownFields(form).map((field) => [field, form[field]]));
  return { method: form.method, ...fields } as DebtRestructuringInput;
}

/**
 * One field as the stale rule sees it (D1225 a′): whether the core accepts it on its own and its
 * value in hundredths. Text the format rule refuses stays as typed, so B "1000000.000" differs
 * from "1000000" while "1000000.00" and "01000000" are one value.
 */
function fieldState(value: string, code?: DebtRestructuringFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${hundredths(value)}`] as const;
}

/**
 * The business key: the company, the method and each shown field's state, so an answer is stale
 * if and only if the method or a shown field's validity or normalised value changes. A hidden
 * field never counts. It never calls the calculation.
 */
export function businessKey(company: string, input: DebtRestructuringInput): string {
  const codes = new Map(
    debtRestructuringFieldIssues(input).map(({ field, code }) => [field, code]),
  );
  const values = input as unknown as Record<DebtRestructuringField, string>;
  const states = debtRestructuringFields[input.method].map((field) =>
    fieldState(values[field] ?? "", codes.get(field)),
  );
  return `${company} ${input.method} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * shown field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: DebtRestructuringForm) {
  const calculated = calculateDebtRestructuring(inputOf(form));
  const issues = new Map<DebtRestructuringField, DebtRestructuringFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
