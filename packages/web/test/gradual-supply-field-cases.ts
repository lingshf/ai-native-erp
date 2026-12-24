// FAMA-95 (D1353): the field-error cases n1–n10 named, the words the page shows for each issue and
// the check the field tests run on a case — every issue marked under its field at once, no result
// and no rule, and ✦'s reason naming the first marked field, else the first empty one (D1280 ②).
// As FAMA-93's safety-stock-field-cases.ts; used by gradual-supply-fields.test.tsx.
import {
  type GradualSupplyField,
  gradualSupplyFieldRange,
  gradualSupplyFieldWhole,
} from "@erp/core/contracts/gradual-supply";
import { type GradualSupplyIssueCase, ma44FieldErrors } from "@erp/core/textbook";
import { expect } from "vitest";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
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
} from "./gradual-supply-support.tsx";

/** What the page says for an issue "field code"; `required` is never marked. */
export function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [GradualSupplyField, string];
  if (code === "invalid")
    return zh[gradualSupplyFieldWhole(field) ? "gs.issue.whole" : "gs.issue.invalid"];
  const [min, max] = gradualSupplyFieldRange(field);
  return zh["gs.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (D empty)",
  "n2 (Km spaces)",
  "n3 (D 3600.5)",
  "n4 (d -0)",
  "n5 (Kb 1e3)",
  "n6 (Ub 21 characters)",
  "n7 (D 0)",
  "n8 (r 100.01)",
  "n9 (p 0)",
  "n10 (Um 1000000)",
];
export const fieldErrorNames = caseNames.length;

const fieldOf = (issue = "") => issue.split(" ")[0] as GradualSupplyField;

/** n1–n10 named. */
export const fieldErrorCases = ma44FieldErrors.map(
  (errors, at) => [caseNames[at] ?? `n${at + 1}`, errors] as const,
);

/** A case typed in: every issue is marked under its field at once; no result and no rule. */
export async function expectFieldErrors(errors: GradualSupplyIssueCase) {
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
