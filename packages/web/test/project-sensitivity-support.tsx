// FAMA-87 (D1332): helpers for the project sensitivity page tests, as FAMA-85's
// convertible-bond-support.tsx. The app, the stubbed ✦ endpoint and the panel's controls are
// FAMA-42's, imported from its support file; this adds the page, its fields, the NPV, break-even
// and sensitivity tables, FA-36's field-naming reasons (D1280 ②), a whole-input fill, the
// no-result check shared by the page and field tests and the task's changes (task "异步事件表":
// v 45, s1; F 100,000, s2; T 25%, `invalid`; n 5.0, a whole number `invalid`; r 20, the whole-set
// rule, case x; p cleared, `required`).
import {
  type ProjectSensitivityField,
  projectSensitivityFieldText,
  projectSensitivityVariables,
} from "@erp/core/contracts/project-sensitivity";
import {
  type ProjectSensitivityContrast,
  type ProjectSensitivitySampleInputs,
  type ProjectSensitivityScenario,
  ma40Contrasts,
  ma40Inputs,
  ma40ProjectSensitivity,
  ma40RuleBreaks,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/project-sensitivity/project-sensitivity-inputs.tsx";
import type { projectSensitivityEn } from "../src/project-sensitivity/project-sensitivity-labels-en.ts";
import { projectSensitivityZh as zh } from "../src/project-sensitivity/project-sensitivity-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

export { press, tab } from "./bank-reconciliation-support.ts";
export {
  answer,
  cancel,
  collapse,
  type Fetcher,
  held,
  holdReply,
  panel,
  panelAlert,
  type Reply,
  refusal,
  send,
  sentBodies,
  settle,
  signals,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

export type Text = typeof zh | typeof projectSensitivityEn;
type AppComponent = typeof App;

/**
 * Renders the app on the page; `query` such as `?sample=MA-40`; `Root` after a module reset;
 * `teaching` turns the teaching tip on.
 */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
  teaching = false,
) {
  window.history.replaceState(null, "", `/#/management/project-sensitivity${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", teaching, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["pjs.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: ProjectSensitivityField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: ProjectSensitivityField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["pjs.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["pjs.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".pjs-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: ProjectSensitivityField, t: Text = zh) =>
  t["pjs.fixField"].replace("{field}", t[`pjs.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: ProjectSensitivityField, t: Text = zh) =>
  t["pjs.missingField"].replace("{field}", t[`pjs.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".pjs-results .pjs-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** A table's body as rows of cell texts; empty without a result. */
const tableRows = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The NPV table as [item, value] rows. */
export const npv = (t: Text = zh) => tableRows(t["pjs.npv"]);
/** The break-even table as [variable, break-even, change %] rows. */
export const breakEven = (t: Text = zh) => tableRows(t["pjs.breakEven"]);
/** The sensitivity table as [variable, NPV at +10%, coefficient] rows. */
export const sensitivity = (t: Text = zh) => tableRows(t["pjs.sensitivity"]);
/** Every result table's rows, empty without a result. */
export const tables = () => [...npv(), ...breakEven(), ...sensitivity()];

/** An amount as the page shows it: digits grouped, a negative with an ASCII "-" (D1332). */
export const groupedText = (value: string, language: Language = "zh") =>
  value.startsWith("-")
    ? `-${decimalText(value.slice(1), language)}`
    : decimalText(value, language);

const npvKeys = [
  "contributionMargin",
  "depreciation",
  "operatingCashFlow",
  "annuityFactor",
  "presentValue",
  "investment",
  "netPresentValue",
] as const;
/** A contrast's NPV value column as the page shows it: amounts grouped, the factor raw. */
export function npvValuesOf({ inputs, expected }: ProjectSensitivityContrast, language?: Language) {
  const investment = projectSensitivityFieldText("investment", inputs.investment);
  const values = { ...expected, investment };
  return npvKeys.map((key) =>
    key === "annuityFactor" ? values[key] : groupedText(values[key], language),
  );
}
/** The NPV table's seven rows with these values. */
export const npvRowsOf = (t: Text, values: readonly string[]) =>
  npvKeys.map((key, at) => [t[`pjs.row.${key}`], values[at]]);
/** A contrast's coefficient column, in the tables' variable order. */
export const coefficientsOf = ({ expected }: ProjectSensitivityContrast) =>
  projectSensitivityVariables.map((variable) => expected.coefficients[variable]);

/** The sample's break-even rows as the page shows them. */
export const breakEvenRowsOf = (
  { variables }: ProjectSensitivityScenario,
  t: Text = zh,
  language: Language = "zh",
) =>
  projectSensitivityVariables.map((name) => [
    t[`pjs.var.${name}`],
    groupedText(variables[name].breakEven, language),
    variables[name].change,
  ]);
/** The sample's sensitivity rows as the page shows them. */
export const sensitivityRowsOf = (
  { variables }: ProjectSensitivityScenario,
  t: Text = zh,
  language: Language = "zh",
) =>
  projectSensitivityVariables.map((name) => [
    t[`pjs.var.${name}`],
    groupedText(variables[name].npvAtTenPercent, language),
    variables[name].coefficient,
  ]);

/** MA-40's three tables in Chinese. */
export const sampleNpv = npvRowsOf(zh, npvValuesOf(ma40ProjectSensitivity));
export const sampleBreakEven = breakEvenRowsOf(ma40ProjectSensitivity);
export const sampleSensitivity = sensitivityRowsOf(ma40ProjectSensitivity);
/** The value of NPV row `at` (6 is the NPV). */
export const valueAt = (at: number) => npv()[at]?.[1];
/** The NPV as a contrast's page shows it. */
export const npvOf = ({ expected }: ProjectSensitivityContrast) =>
  groupedText(expected.netPresentValue);
/** The sentences under the tables, in order: method, top, runnerUp, adverseTen. */
export const claims = () =>
  [...document.querySelectorAll(".pjs-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".pjs-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".pjs-results")?.textContent ?? "";

const { lowerCost, lowerFixedCost } = ma40Contrasts;
/** x: r 20, the whole-set rule npv_not_positive. */
const ruleX = ma40RuleBreaks.find(({ inputs }) => inputs.discountRate !== ma40Inputs.discountRate);

/** v 45 (s1): both claims turn. */
export const lowerCostChange = () =>
  type(input("unitVariableCost"), lowerCost.inputs.unitVariableCost);
/** v back to the sample's 60. */
export const mendCost = () => type(input("unitVariableCost"), ma40Inputs.unitVariableCost);
/** F 100,000 (s2): only adverseTen turns. */
export const lowerFixedCostChange = () => type(input("fixedCost"), lowerFixedCost.inputs.fixedCost);
/** T 25%: a sign in a decimal field, `invalid` (n3). */
export const percentTax = () => type(input("taxRate"), `${ma40Inputs.taxRate}%`);
export const mendTax = () => type(input("taxRate"), ma40Inputs.taxRate);
/** r 20 (case x): NPV is not positive, the whole-set rule. */
export const breakRule = () => type(input("discountRate"), ruleX?.inputs.discountRate ?? "");
/** r back to the sample's 10: mends the whole-set rule. */
export const mendRule = () => type(input("discountRate"), ma40Inputs.discountRate);
/** p cleared: `required`. */
export const clearPrice = () => type(input("price"), "");
/** p back to the sample's 100: mends a cleared p. */
export const mendPrice = () => type(input("price"), ma40Inputs.price);

/** Types a whole input into the form, as a student would. */
export function fill(inputs: ProjectSensitivitySampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as ProjectSensitivityField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: ProjectSensitivityContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-40 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-40");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Focus on the open panel's collapse button. */
export const focusInPanel = () =>
  within(panel() as HTMLElement)
    .getByRole("button", { name: interpretLabels.zh.collapse })
    .focus();

/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
export function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
