// FAMA-99 (D1365): the field-error cases n1–n12 named, the words the page shows for each issue
// and the check the field tests run on a case — every issue marked under its field at once, no
// result and no rule, and ✦'s reason naming the first marked field, else the first empty one
// (D1280 ②). As FAMA-97's unequal-life-projects-field-cases.ts; used by
// capital-structure-fields.test.tsx.
import {
  type CapitalStructureField,
  capitalStructureFieldRange,
} from "@erp/core/contracts/capital-structure";
import { type CapitalStructureIssueCase, ma46FieldErrors } from "@erp/core/textbook";
import { expect } from "vitest";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  expectNoResult,
  fill,
  fixReason,
  input,
  invalidMarks,
  issueOf,
  missingReason,
  open,
  rules,
} from "./capital-structure-support.tsx";

/** What the page says for an issue "field code"; `required` is never marked. */
export function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [CapitalStructureField, string];
  if (code === "invalid") return zh["csd.issue.invalid"];
  const [min, max] = capitalStructureFieldRange(field);
  return zh["csd.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (EBIT empty)",
  "n2 (β2 spaces)",
  "n3 (T 25%)",
  "n4 (D3 -100)",
  "n5 (β1 1.205)",
  "n6 (D2 21 characters)",
  "n7 (EBIT 0)",
  "n8 (β3 0)",
  "n9 (Rf 20.01)",
  "n10 (Kd1 30.01)",
  "n11 (T 50.01)",
  "n12 (Rm 40.01)",
];
export const fieldErrorNames = caseNames.length;

const fieldOf = (issue = "") => issue.split(" ")[0] as CapitalStructureField;

/** n1–n12 named. */
export const fieldErrorCases = ma46FieldErrors.map(
  (errors, at) => [caseNames[at] ?? `n${at + 1}`, errors] as const,
);

/** A case typed in: every issue is marked under its field at once; no result and no rule. */
export async function expectFieldErrors(errors: CapitalStructureIssueCase) {
  await open();
  fill(errors.inputs);
  const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
  for (const issue of marked) {
    const name = fieldOf(issue);
    expect(issueOf(name), issue).toBe(issueWords(issue));
    expect(input(name).getAttribute("aria-invalid")).toBe("true");
  }
  expect(invalidMarks()).toHaveLength(marked.length);
  expect(rules()).toEqual([]);
  // D1280 ②: a marked field is named before any empty one.
  const first = fieldOf(marked[0] ?? errors.issues[0]);
  expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
}
