import {
  type NonmonetaryExchangeBasisChoice,
  type NonmonetaryExchangeBootDirection,
  type NonmonetaryExchangeField,
  type NonmonetaryExchangeFieldCode,
  type NonmonetaryExchangeInput,
  calculateNonmonetaryExchange,
  hundredths,
  nonmonetaryExchangeFieldIssues,
  nonmonetaryExchangeFields,
} from "@erp/core/contracts/nonmonetary-exchange";

// FAMA-62 (D1240): FA-31's form and what the page derives from it without React: the input the
// page sends, the business key and the issues by field. The form keeps the boot while no boot is
// chosen, so it survives switching away and back; it leaves the page only with a direction.

/** The two choices and every amount field, the boot included. */
export type NonmonetaryExchangeForm = {
  readonly fairValueBasis: NonmonetaryExchangeBasisChoice;
  readonly bootDirection: NonmonetaryExchangeBootDirection;
} & Readonly<Record<NonmonetaryExchangeField, string>>;

/** A new page: fair value basis, no boot and every field empty. */
export const emptyForm: NonmonetaryExchangeForm = {
  fairValueBasis: "yes",
  bootDirection: "none",
  carryingAmount: "",
  fairValue: "",
  boot: "",
  fees: "",
};

/** Teaching sample FA-31 (FAMA-62), the same numbers as `@erp/core/textbook` `fa31Inputs`. */
export const fa31Form: NonmonetaryExchangeForm = {
  fairValueBasis: "yes",
  bootDirection: "paid",
  carryingAmount: "600000.00",
  fairValue: "750000.00",
  boot: "50000.00",
  fees: "10000.00",
};

/** The shown amount fields in Tab order: the boot only with a direction. */
export const shownFields = (form: NonmonetaryExchangeForm) =>
  nonmonetaryExchangeFields(form.bootDirection);

/** The core's input: the choices and exactly the shown fields, so a hidden boot never reaches ✦. */
export function inputOf(form: NonmonetaryExchangeForm): NonmonetaryExchangeInput {
  const fields = Object.fromEntries(shownFields(form).map((field) => [field, form[field]]));
  const { fairValueBasis, bootDirection } = form;
  return { fairValueBasis, bootDirection, ...fields } as NonmonetaryExchangeInput;
}

/**
 * One field as the stale rule sees it (D1240 a′): whether the core accepts it on its own and its
 * value in hundredths. Text the format rule refuses stays as typed, so F "750000.000" differs
 * from "750000" while "750000.00" and "0750000" are one value.
 */
function fieldState(value: string, code?: NonmonetaryExchangeFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${hundredths(value)}`] as const;
}

/**
 * The business key: the company, both choices and each shown field's state, so an answer is
 * stale if and only if a choice or a shown field's validity or normalised value changes. A hidden
 * boot never counts. It never calls the calculation.
 */
export function businessKey(company: string, input: NonmonetaryExchangeInput): string {
  const codes = new Map(
    nonmonetaryExchangeFieldIssues(input).map(({ field, code }) => [field, code]),
  );
  const values = input as unknown as Record<NonmonetaryExchangeField, string>;
  const states = nonmonetaryExchangeFields(input.bootDirection).map((field) =>
    fieldState(values[field] ?? "", codes.get(field)),
  );
  return `${company} ${input.fairValueBasis} ${input.bootDirection} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — and each
 * shown field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: NonmonetaryExchangeForm) {
  const calculated = calculateNonmonetaryExchange(inputOf(form));
  const issues = new Map<NonmonetaryExchangeField, NonmonetaryExchangeFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
