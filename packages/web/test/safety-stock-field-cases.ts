// FAMA-93 (D1348): the field-error cases n1–n10 named and split by field group, the words the page
// shows for each issue and the check both field tests run on a case — every issue marked under
// its field at once, no result and no rule, and ✦'s reason naming the first marked field, else
// the first empty one (D1280 ②). Shared by safety-stock-cost-fields.test.tsx and
// safety-stock-level-fields.test.tsx.
import {
  type SafetyStockField,
  safetyStockCostFields,
  safetyStockFieldRange,
  safetyStockFieldWhole,
} from "@erp/core/contracts/safety-stock";
import { ma43FieldErrors, type SafetyStockIssueCase } from "@erp/core/textbook";
import { expect } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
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
} from "./safety-stock-support.tsx";

/** What the page says for an issue "field code"; `required` is never marked. */
export function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [SafetyStockField, string];
  if (code === "invalid")
    return zh[safetyStockFieldWhole(field) ? "ss.issue.whole" : "ss.issue.invalid"];
  const [min, max] = safetyStockFieldRange(field);
  return zh["ss.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (N empty)",
  "n2 (Ku spaces)",
  "n3 (demand 1 80.5)",
  "n4 (probability 2 -0)",
  "n5 (Kc 1e3)",
  "n6 (demand 3 21 characters)",
  "n7 (N 0)",
  "n8 (probability 3 100.01)",
  "n9 (demand 5 10000000)",
  "n10 (Ku 1000000)",
];
export const fieldErrorNames = caseNames.length;

const fieldOf = (issue = "") => issue.split(" ")[0] as SafetyStockField;
const isCost = (field: SafetyStockField) =>
  (safetyStockCostFields as readonly SafetyStockField[]).includes(field);

/** n1–n10 named, those of the orders and costs group or those of the distribution's. */
export const fieldErrorCases = (group: "costs" | "levels") =>
  ma43FieldErrors
    .map((errors, at) => [caseNames[at] ?? `n${at + 1}`, errors] as const)
    .filter(([, errors]) => isCost(fieldOf(errors.issues[0])) === (group === "costs"));

/** A case typed in: every issue is marked under its field at once; no result and no rule. */
export async function expectFieldErrors(errors: SafetyStockIssueCase) {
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
