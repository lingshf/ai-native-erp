import {
  calculateProvision,
  MAX_OUTCOMES,
  type ProvisionCommonField,
  type ProvisionFieldCode,
  type ProvisionInput,
  type ProvisionMode,
  type ProvisionOutcomeInput,
} from "@erp/core/contracts/provisions";

// FAMA-48 (D1141): FA-24's form as the page holds it and what the page derives from it without
// React: the core input, the business key and the issues. The form keeps both the outcome rows
// and the range, so switching modes and back restores what was typed; only the current mode's
// fields reach the core and the ✦ request (D1141 ④).

export type OutcomeRow = ProvisionOutcomeInput & { readonly id: number };
export type OutcomeField = keyof ProvisionOutcomeInput;
export type RangeField = "low" | "high";
export type FormField = ProvisionCommonField | RangeField;
export interface ProvisionsForm extends Readonly<Record<FormField, string>> {
  readonly mode: ProvisionMode;
  readonly outcomes: readonly OutcomeRow[];
}

export { MAX_OUTCOMES };
export const commonFields = [
  "likelihood",
  "years",
  "rate",
  "reimbursement",
  "reimbursementCertainty",
] as const satisfies readonly ProvisionCommonField[];

export const blankOutcome: ProvisionOutcomeInput = { amount: "", probability: "" };

/** A new page: the default population mode with one empty row (D1141: rows 1 to 5). */
export const emptyForm = {
  mode: "population",
  outcomes: [blankOutcome],
  low: "",
  high: "",
  likelihood: "",
  years: "",
  rate: "",
  reimbursement: "",
  reimbursementCertainty: "",
} as const;

/** Teaching sample FA-24 (FAMA-48), the same numbers as `@erp/core/textbook` `fa24Inputs`. */
export const fa24Form = {
  ...emptyForm,
  outcomes: [
    { amount: "0.00", probability: "80" },
    { amount: "300000.00", probability: "15" },
    { amount: "1200000.00", probability: "5" },
  ],
  likelihood: "90",
  years: "1",
  rate: "5",
  reimbursement: "30000.00",
  reimbursementCertainty: "96",
} as const;

const withoutId = ({ id: _key, ...row }: OutcomeRow): ProvisionOutcomeInput => row;

/** The current mode's fields without row keys: exactly what the core and ✦ receive. */
export function coreInput(form: ProvisionsForm): ProvisionInput {
  const common = {
    likelihood: form.likelihood,
    years: form.years,
    rate: form.rate,
    reimbursement: form.reimbursement,
    reimbursementCertainty: form.reimbursementCertainty,
  };
  if (form.mode === "range") return { ...common, mode: "range", low: form.low, high: form.high };
  return { ...common, mode: form.mode, outcomes: form.outcomes.map(withoutId) };
}

/** "5", "5.0" and "5.00" as one value (hundredths); anything else as typed. */
function normalised(value: string) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/u.exec(value);
  if (!match) return value;
  const [, whole = "0", fraction = ""] = match;
  return `${BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))}`;
}
const inHundredths = (values: readonly string[]) => values.map(normalised);

/**
 * The business key (S59 rule 11): the company, the mode and every input in hundredths (cents for
 * amounts, hundredths of a percent for percentages, years × 100), rows in input order, so "5"
 * and "5.00" are one key.
 */
export function businessKey(company: string, input: ProvisionInput): string {
  const estimate =
    input.mode === "range"
      ? [inHundredths([input.low, input.high])]
      : input.outcomes.map((row) => inHundredths([row.amount, row.probability]));
  const common = inHundredths(commonFields.map((field) => input[field]));
  return `${company} ${JSON.stringify([input.mode, common, ...estimate])}`;
}

/**
 * The core's result, and each filled field's problem by its path, e.g. `outcomes.2.probability`;
 * the sum of the probabilities is `outcomes` and a range out of order is `high`.
 */
export function issuesByPath(input: ProvisionInput) {
  const calculated = calculateProvision(input);
  const issues = new Map<string, ProvisionFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(path.join("."), code);
  return { calculated, issues };
}
