import {
  type ShareBasedPaymentFieldCode,
  type ShareBasedPaymentInput,
  type ShareBasedPaymentIssuePath,
  type ShareBasedPaymentScalarField,
  calculateShareBasedPayment,
  hundredths,
  shareBasedPaymentFieldIssues,
  shareBasedPaymentText,
  shareBasedPaymentYears,
} from "@erp/core/contracts/share-based-payment";

// FAMA-58 (D1217): FA-29's form and what the page derives from it without React: the year rows
// that follow n, the business key and the issues by field. The form is the core's own input, so
// the page, the core and ✦ all read the same object.

/** The scalar inputs before the year rows, in Tab order (D1217 page). */
export const grantFields = [
  "fairValue",
  "optionsPerPerson",
  "grantees",
  "vestingYears",
] as const satisfies readonly ShareBasedPaymentScalarField[];
/** The scalar inputs after the year rows. */
export const exerciseFields = [
  "exercisePrice",
  "parValue",
  "exercisedPersons",
] as const satisfies readonly ShareBasedPaymentScalarField[];

/** A new page: every field empty and no year rows. */
export const emptyForm: ShareBasedPaymentInput = {
  fairValue: "",
  optionsPerPerson: "",
  grantees: "",
  vestingYears: "",
  left: [],
  expected: [],
  exercisePrice: "",
  parValue: "",
  exercisedPersons: "",
};

/** Teaching sample FA-29 (FAMA-58), the same numbers as `@erp/core/textbook` `fa29Inputs`. */
export const fa29Form: ShareBasedPaymentInput = {
  fairValue: "12.00",
  optionsPerPerson: "200",
  grantees: "150",
  vestingYears: "3",
  left: ["10", "18", "24"],
  expected: ["25", "22"],
  exercisePrice: "4.00",
  parValue: "1.00",
  exercisedPersons: "126",
};

const resized = (values: readonly string[], length: number) =>
  Array.from({ length }, (_, at) => values[at] ?? "");

/**
 * The form with n typed: a valid n keeps the first rows, empties the new ones and drops the rest,
 * so a removed row's values never reach ✦ (rule 24); an invalid n leaves the rows as they are,
 * hidden.
 */
export function withVestingYears(
  form: ShareBasedPaymentInput,
  text: string,
): ShareBasedPaymentInput {
  const vestingYears = shareBasedPaymentText(text);
  const years = shareBasedPaymentYears({ vestingYears });
  if (years === undefined) return { ...form, vestingYears };
  return {
    ...form,
    vestingYears,
    left: resized(form.left, years),
    expected: resized(form.expected, years - 1),
  };
}

/** A field's place as one string: `fairValue`, `left.0`. */
export const pathKey = (path: ShareBasedPaymentIssuePath) => path.join(".");

/** Every field shown, in Tab order: the year rows only for a valid n. */
function shownPaths(form: ShareBasedPaymentInput): ShareBasedPaymentIssuePath[] {
  const years = shareBasedPaymentYears(form) ?? 0;
  const rows = Array.from({ length: years }, (_, at): ShareBasedPaymentIssuePath[] =>
    at < years - 1
      ? [
          ["left", at],
          ["expected", at],
        ]
      : [["left", at]],
  ).flat();
  const scalar = (field: ShareBasedPaymentScalarField): ShareBasedPaymentIssuePath => [field];
  return [...grantFields.map(scalar), ...rows, ...exerciseFields.map(scalar)];
}

/** The text at one place in the form. */
export function valueAt(form: ShareBasedPaymentInput, path: ShareBasedPaymentIssuePath) {
  const [field, at = 0] = path;
  return field === "left" || field === "expected" ? (form[field][at] ?? "") : form[field];
}

/**
 * One field as the stale rule sees it (D1217 a′): whether the core accepts it on its own and its
 * value in hundredths. Text the format rule refuses stays as typed, so FV "12.000" differs from
 * "12.00" while "12" and "12.00", or G "150" and "0150", are one value.
 */
function fieldState(value: string, code?: ShareBasedPaymentFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${hundredths(shareBasedPaymentText(value))}`] as const;
}

/**
 * The business key: the company and each shown field's state, so an answer is stale if and only
 * if a field's validity or normalised value changes, or n adds or removes rows. It never calls
 * the calculation.
 */
export function businessKey(company: string, form: ShareBasedPaymentInput): string {
  const codes = new Map(
    shareBasedPaymentFieldIssues(form).map(({ path, code }) => [pathKey(path), code]),
  );
  const states = shownPaths(form).map((path) =>
    fieldState(valueAt(form, path), codes.get(pathKey(path))),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * field's problem by `pathKey`. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: ShareBasedPaymentInput) {
  const calculated = calculateShareBasedPayment(form);
  const issues = new Map<string, ShareBasedPaymentFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues) {
    if (code !== "required") issues.set(pathKey(path), code);
  }
  return { calculated, issues };
}
