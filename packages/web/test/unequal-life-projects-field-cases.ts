// FAMA-97 (D1362): the field-error cases n1–n11 named, the words the page shows for each issue
// and the check the field tests run on a case — every issue marked under its field at once, no
// result and no rule, and ✦'s reason naming the first marked field, else the first empty one
// (D1280 ②). As FAMA-95's gradual-supply-field-cases.ts; used by
// unequal-life-projects-fields.test.tsx.
import {
  type UnequalLifeProjectsField,
  unequalLifeProjectsFieldRange,
  unequalLifeProjectsFieldWhole,
} from "@erp/core/contracts/unequal-life-projects";
import { ma45FieldErrors, type UnequalLifeProjectsIssueCase } from "@erp/core/textbook";
import { expect } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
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
} from "./unequal-life-projects-support.tsx";

/** What the page says for an issue "field code"; `required` is never marked. */
export function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [UnequalLifeProjectsField, string];
  if (code === "invalid")
    return zh[unequalLifeProjectsFieldWhole(field) ? "ulp.issue.whole" : "ulp.issue.invalid"];
  const [min, max] = unequalLifeProjectsFieldRange(field);
  return zh["ulp.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (IA empty)",
  "n2 (CB spaces)",
  "n3 (nA 3.5)",
  "n4 (IB -100)",
  "n5 (k 10%)",
  "n6 (CA 21 characters)",
  "n7 (IA 0)",
  "n8 (nB 21)",
  "n9 (k 0.99)",
  "n10 (k 50.01)",
  "n11 (CB 1.234)",
];
export const fieldErrorNames = caseNames.length;

const fieldOf = (issue = "") => issue.split(" ")[0] as UnequalLifeProjectsField;

/** n1–n11 named. */
export const fieldErrorCases = ma45FieldErrors.map(
  (errors, at) => [caseNames[at] ?? `n${at + 1}`, errors] as const,
);

/** A case typed in: every issue is marked under its field at once; no result and no rule. */
export async function expectFieldErrors(errors: UnequalLifeProjectsIssueCase) {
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
