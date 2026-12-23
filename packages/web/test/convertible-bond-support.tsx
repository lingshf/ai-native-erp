// FAMA-85 (D1327): helpers for the convertible-bond page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the year table and the financing-cost table, FA-36's field-naming reasons (D1280 ②), a
// whole-input fill, the no-result check shared by the page and field tests and the task's changes
// (task "异步事件表": g 2, case b; R 80, case c; g 6%, `invalid`; k 8.0, a whole number `invalid`;
// n 5, the whole-set rule, case r1; R cleared, `required`).
import type { ConvertibleBondField } from "@erp/core/contracts/convertible-bond";
import {
  type ConvertibleBondContrast,
  type ConvertibleBondSampleInputs,
  type ConvertibleBondSampleYear,
  ma39ConvertibleBond,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fieldId } from "../src/convertible-bond/convertible-bond-inputs.tsx";
import type { convertibleBondEn } from "../src/convertible-bond/convertible-bond-labels-en.ts";
import { convertibleBondZh as zh } from "../src/convertible-bond/convertible-bond-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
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

export type Text = typeof zh | typeof convertibleBondEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-39`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/convertible-bond${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["cvb.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: ConvertibleBondField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: ConvertibleBondField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["cvb.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["cvb.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".cvb-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: ConvertibleBondField, t: Text = zh) =>
  t["cvb.fixField"].replace("{field}", t[`cvb.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: ConvertibleBondField, t: Text = zh) =>
  t["cvb.missingField"].replace("{field}", t[`cvb.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".cvb-results .cvb-note")?.textContent;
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
/** The year table as [year end, straight-bond, conversion, floor] rows. */
export const years = (t: Text = zh) => tableRows(t["cvb.years"]);
/** The financing-cost table as [item, value] rows. */
export const financing = (t: Text = zh) => tableRows(t["cvb.financing"]);

/** Year rows as the page shows them: the amounts with digit groups. */
export const yearRowsOf = (rows: readonly ConvertibleBondSampleYear[], language: Language = "zh") =>
  rows.map(([year, ...values]) => [String(year), ...values.map((v) => decimalText(v, language))]);
/** A contrast's value column as the page shows it: Ic and X grouped, the two percentages not. */
export const valuesOf = ({ expected: e }: ConvertibleBondContrast, language: Language = "zh") => [
  decimalText(e.coupon, language),
  decimalText(e.investorReceives, language),
  e.preTaxCost,
  e.preTaxEquityCost,
];
const rowKeys = [
  "cvb.row.coupon",
  "cvb.row.investorReceives",
  "cvb.row.preTaxCost",
  "cvb.row.preTaxEquityCost",
] as const;
/** The four rows with these values, the call year `k` named in the second. */
export const rowsOf = (t: Text, values: readonly string[], k = "8") =>
  rowKeys.map((key, at) => [t[key].replace("{k}", k), values[at]]);
/** MA-39's four values: Ic, X, the pre-tax cost and the pre-tax cost of equity. */
export const sampleValues = valuesOf(ma39ConvertibleBond);
/** MA-39's financing rows in Chinese. */
export const sampleFinancing = rowsOf(zh, sampleValues);
/** The value of financing row `at` (0 Ic, 1 X, 2 pre-tax cost, 3 pre-tax cost of equity). */
export const valueAt = (at: number) => financing()[at]?.[1];
/** The sentences under the tables, in order: method, conversion, range. */
export const claims = () =>
  [...document.querySelectorAll(".cvb-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".cvb-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".cvb-results")?.textContent ?? "";

/** g 2 (case b): redeemed, and the cost falls to the straight-bond rate's side. */
export const slowGrowth = () => type(input("growthRate"), "2");
/** R 80 (case c): the cost rises above the pre-tax cost of equity. */
export const doubleRatio = () => type(input("conversionRatio"), "80");
/** g 6%: a sign in a decimal field, `invalid`. */
export const percentGrowth = () => type(input("growthRate"), "6%");
export const mendGrowth = () => type(input("growthRate"), "6");
/** n 5 (case r1): the call year is after the term, the whole-set rule. */
export const breakRule = () => type(input("term"), "5");
/** n back to the sample's 10: mends the whole-set rule. */
export const mendTerm = () => type(input("term"), "10");
/** R cleared: `required`. */
export const clearRatio = () => type(input("conversionRatio"), "");
/** R back to the sample's 40: mends a cleared R. */
export const mendRatio = () => type(input("conversionRatio"), "40");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: ConvertibleBondSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as ConvertibleBondField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: ConvertibleBondContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-39 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-39");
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
  expect(years()).toEqual([]);
  expect(financing()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
