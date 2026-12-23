import {
  calculateManagerialStatementAnalysis,
  type ManagerialStatementAnalysisField,
  type ManagerialStatementAnalysisFieldCode,
  type ManagerialStatementAnalysisFieldIssue,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisFieldIssues,
  managerialStatementAnalysisFieldText,
  managerialStatementAnalysisFields,
} from "@erp/core/contracts/managerial-statement-analysis";

// FAMA-89 (D1337): MA-41's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the ten fields as typed,
// trimmed.

export type ManagerialStatementAnalysisForm = ManagerialStatementAnalysisInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  managerialStatementAnalysisFields.map((field) => [field, ""]),
) as ManagerialStatementAnalysisForm;

/** Teaching sample MA-41 (FAMA-89), the same values as `@erp/core/textbook` `ma41Inputs`. */
export const ma41Form: ManagerialStatementAnalysisForm = {
  priorRevenue: "6000000",
  priorOperatingProfit: "360000",
  priorInterest: "48000",
  priorNetOperatingAssets: "2400000",
  priorNetDebt: "800000",
  currentRevenue: "7560000",
  currentOperatingProfit: "378000",
  currentInterest: "84000",
  currentNetOperatingAssets: "2700000",
  currentNetDebt: "1200000",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<
  ManagerialStatementAnalysisField,
  ManagerialStatementAnalysisFieldCode
>;

const byField = (issues: readonly ManagerialStatementAnalysisFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: ManagerialStatementAnalysisInput) =>
  byField(managerialStatementAnalysisFieldIssues(input));

/**
 * One field as the stale rule sees it (D1337 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "7560000.00", "07560000" and
 * "7560000" are one revenue while "84,000" is not an interest.
 */
function fieldState(value: string, code?: ManagerialStatementAnalysisFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, managerialStatementAnalysisFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(
  company: string,
  input: ManagerialStatementAnalysisInput,
  codes: FieldCodes,
) {
  const states = managerialStatementAnalysisFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: ManagerialStatementAnalysisForm) {
  const calculated = calculateManagerialStatementAnalysis(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
