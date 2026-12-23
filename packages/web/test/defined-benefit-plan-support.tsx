// FAMA-84 (D1326): helpers for the defined-benefit-plan page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields, the three result tables and the entry, the field-naming reasons (D1280 ②), the
// whole-set rule texts, a whole-input fill, the no-result check and the task's changes (task
// "异步事件表": A1 930, case a; A1 920, case b; A1 1,200, case d; A1 1,150, d′; A1 870.001,
// `invalid` (a′); SC cleared, `required`, row i).
import {
  type DefinedBenefitPlanField,
  definedBenefitPlanFieldText,
} from "@erp/core/contracts/defined-benefit-plan";
import type {
  DefinedBenefitPlanContrast,
  DefinedBenefitPlanSampleInputs,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/defined-benefit-plan/defined-benefit-plan-inputs.tsx";
import type { definedBenefitPlanEn } from "../src/defined-benefit-plan/defined-benefit-plan-labels-en.ts";
import { definedBenefitPlanZh as zh } from "../src/defined-benefit-plan/defined-benefit-plan-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { press, prefer } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

export { press, tab } from "./bank-reconciliation-support.ts";
export {
  answer,
  cancel,
  collapse,
  type Fetcher,
  held,
  panel,
  panelAlert,
  type Reply,
  send,
  sentBodies,
  settle,
  signals,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

export type Text = typeof zh | typeof definedBenefitPlanEn;
type AppComponent = typeof App;

/** Every test file's afterEach: unmount, unstub the endpoint and forget the preferences. */
export function resetPage() {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
}

/** Renders the app on the page; `query` such as `?sample=FA-41`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/defined-benefit-plan${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["dbp.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: DefinedBenefitPlanField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: DefinedBenefitPlanField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["dbp.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["dbp.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".dbp-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: DefinedBenefitPlanField, t: Text = zh) =>
  t["dbp.fixField"].replace("{field}", t[`dbp.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: DefinedBenefitPlanField, t: Text = zh) =>
  t["dbp.missingField"].replace("{field}", t[`dbp.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".dbp-results .dbp-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}
/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
export function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}
/** Focus on the open panel's collapse button. */
export const focusInPanel = () =>
  within(panel() as HTMLElement)
    .getByRole("button", { name: interpretLabels.zh.collapse })
    .focus();

/** A result table's body as [item, amount] rows; empty when it is not shown. */
const table = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** 设定受益义务. */
export const obligation = (t: Text = zh) => table(t["dbp.obligation"]);
/** 计划资产. */
export const assets = (t: Text = zh) => table(t["dbp.assets"]);
/** 净负债的变动. */
export const netLiability = (t: Text = zh) => table(t["dbp.netLiability"]);
/** All three tables, in the page's order. */
export const tables = (t: Text = zh) => [obligation(t), assets(t), netLiability(t)];

type RowKey = Extract<keyof Text, `dbp.row.${string}`>;
/** Each table's row keys, in the page's order. */
const rowKeys = [
  "openingObligation addCurrentServiceCost interestCost benefitsPaid expectedClosing closingObligation actuarialLoss",
  "openingAssets interestIncome addContributions benefitsPaid expectedClosing closingAssets returnExcludingInterest",
  "openingNetLiability currentServiceCost netInterest profitOrLoss otherComprehensiveIncome contributions closingNetLiability",
].map((names) => names.split(" ").map((name) => `dbp.row.${name}` as RowKey));
/** The "加：" rows of the first two tables (FAMA-84 sample table) and the input each one shows. */
const addedInput: Partial<Record<string, DefinedBenefitPlanField>> = {
  addCurrentServiceCost: "currentServiceCost",
  addContributions: "contributions",
};
type Amounts = readonly [readonly string[], readonly string[], readonly string[]];
/** The three tables' rows with these amounts (as shown), in the tables' order. */
export const tablesOf = (amounts: Amounts, t: Text = zh) =>
  rowKeys.map((keys, at) => keys.map((key, row) => [t[key], amounts[at]?.[row]]));

/** FA-41's three tables, the task's sample table and its net liability line. */
export const sampleAmounts: Amounts = [
  ["1,000.00", "120.00", "50.00", "60.00", "1,110.00", "1,150.00", "40.00"],
  ["800.00", "40.00", "100.00", "60.00", "880.00", "870.00", "\u221210.00"],
  ["200.00", "120.00", "10.00", "130.00", "\u221250.00", "100.00", "280.00"],
];
export const sampleTables = tablesOf(sampleAmounts);

/**
 * A contrast's amounts as the page shows them: a row named after an input echoes it to the cent,
 * every other row is the expected figure of its name ("expected closing" per table).
 */
export function amountsOf(
  { inputs, expected }: DefinedBenefitPlanContrast,
  language: Language = "zh",
): Amounts {
  const shownAmount = (value: string) => decimalText(value, language);
  const amount = (key: string, at: number) => {
    const name = key.replace("dbp.row.", "");
    const field = addedInput[name] ?? name;
    if (field in inputs)
      return shownAmount(definedBenefitPlanFieldText(inputs[field as DefinedBenefitPlanField]));
    if (name === "expectedClosing")
      return shownAmount(at === 0 ? expected.expectedObligation : expected.expectedAssets);
    return shownAmount(expected[name as keyof typeof expected] as string);
  };
  const [first, second, third] = rowKeys.map((keys, at) => keys.map((key) => amount(key, at)));
  return [first ?? [], second ?? [], third ?? []];
}

/** The claim sentence under the tables. */
export const claims = () =>
  [...document.querySelectorAll(".dbp-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".dbp-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".dbp-results")?.textContent ?? "";

/** Case a: A1 930, a gain. */
export const gainAssets = () => type(input("closingAssets"), "930");
/** Case b: A1 920, no remeasurement. */
export const evenAssets = () => type(input("closingAssets"), "920");
/** Case d: A1 1,200 above the obligation — the whole-set rule plan_surplus. */
export const surplusAssets = () => type(input("closingAssets"), "1200");
/** Case d′: A1 1,150, equal to the obligation — computed again. */
export const fundedAssets = () => type(input("closingAssets"), "1150");
/** A1 870.001: three decimal places, `invalid` (a′). */
export const fractionalAssets = () => type(input("closingAssets"), "870.001");
export const mendAssets = () => type(input("closingAssets"), "870");
/** SC cleared (n4, row i): `required`. */
export const clearServiceCost = () => type(input("currentServiceCost"), "");
export const mendServiceCost = () => type(input("currentServiceCost"), "120.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: DefinedBenefitPlanSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as DefinedBenefitPlanField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: DefinedBenefitPlanContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** FA-41 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-41");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Switches to company B and back to A, waiting for the address each time. */
export async function roundTrip() {
  switchCompany("BRANCH");
  await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
  switchCompany("DEFAULT");
  await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(tables()).toEqual([[], [], []]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
