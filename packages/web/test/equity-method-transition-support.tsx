// FAMA-86 (D1331): helpers for the equity-method-transition page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields, the four result tables and the entry, the field-naming reasons (D1280 ②), the
// whole-set rule texts, a whole-input fill, the no-result check and the task's changes (FV0
// 11,000,000, b; P 1,800,000, d; pd 40.01, r1; pd 40, r1′; P 2,600,000.001 (a′); r cleared, i).
import {
  type EquityMethodTransitionField,
  equityMethodTransitionFieldText,
} from "@erp/core/contracts/equity-method-transition";
import type {
  EquityMethodTransitionContrast,
  EquityMethodTransitionExpectation,
  EquityMethodTransitionSampleInputs,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/equity-method-transition/equity-method-transition-inputs.tsx";
import type { equityMethodTransitionEn } from "../src/equity-method-transition/equity-method-transition-labels-en.ts";
import { equityMethodTransitionZh as zh } from "../src/equity-method-transition/equity-method-transition-labels.ts";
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

export type Text = typeof zh | typeof equityMethodTransitionEn;
type AppComponent = typeof App;

/** Every test file's afterEach: unmount, unstub the endpoint and forget the preferences. */
export function resetPage() {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
}

/** Renders the app on the page; `query` such as `?sample=FA-42`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/equity-method-transition${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["emt.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: EquityMethodTransitionField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: EquityMethodTransitionField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["emt.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["emt.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".emt-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: EquityMethodTransitionField, t: Text = zh) =>
  t["emt.fixField"].replace("{field}", t[`emt.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: EquityMethodTransitionField, t: Text = zh) =>
  t["emt.missingField"].replace("{field}", t[`emt.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".emt-results .emt-note")?.textContent;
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
/** 处置部分. */
export const disposal = (t: Text = zh) => table(t["emt.disposal"]);
/** 初始投资成本的比较. */
export const initialCost = (t: Text = zh) => table(t["emt.initialCost"]);
/** 追溯调整后的账面价值. */
export const adjusted = (t: Text = zh) => table(t["emt.adjusted"]);
/** 留存收益与本年投资收益. */
export const earnings = (t: Text = zh) => table(t["emt.earnings"]);
/** All four tables, in the page's order. */
export const tables = (t: Text = zh) => [disposal(t), initialCost(t), adjusted(t), earnings(t)];
export const noTables = [[], [], [], []];

type Source = EquityMethodTransitionField | keyof EquityMethodTransitionExpectation;
/** Each table's rows, in the page's order: the row's key and the input or figure it shows. */
const rowSources: (readonly [string, Source])[][] = [
  "disposalProceeds lessCarryingAmountSold:disposedCarryingAmount disposalGain",
  "originalCost lessCarryingAmountSold:disposedCarryingAmount remainingCost retainedFairShare costLessShare costAdjustment",
  "remainingCost addCostAdjustment:costAdjustment addPriorShare:priorShare addCurrentShareToIncome:currentShare addOciShare:ociShare adjustedCarryingAmount",
  "retainedEarningsAdjustment surplusReserve undistributedProfit disposalGain addCurrentShare:currentShare investmentIncome",
].map((rows) =>
  rows.split(" ").map((row) => {
    const [key = "", source = key] = row.split(":");
    return [key, source as Source] as const;
  }),
);
type RowKey = Extract<keyof Text, `emt.row.${string}`>;
type Amounts = readonly (readonly string[])[];
/** The four tables' rows with these amounts (as shown), in the tables' order. */
export const tablesOf = (amounts: Amounts, t: Text = zh) =>
  rowSources.map((rows, at) =>
    rows.map(([key], row) => [t[`emt.row.${key}` as RowKey], amounts[at]?.[row]]),
  );

/** FA-42's four tables, the task's sample tables. */
export const sampleAmounts: Amounts = [
  ["2,600,000.00", "2,000,000.00", "600,000.00"],
  ["6,000,000.00", "2,000,000.00", "4,000,000.00", "3,600,000.00", "400,000.00", "0.00"],
  ["4,000,000.00", "0.00", "480,000.00", "200,000.00", "80,000.00", "4,760,000.00"],
  ["480,000.00", "48,000.00", "432,000.00", "600,000.00", "200,000.00", "800,000.00"],
];
export const sampleTables = tablesOf(sampleAmounts);

/** A contrast's amounts as the page shows them: an input echoed to the cent, else its figure. */
export function amountsOf(
  { inputs, expected }: EquityMethodTransitionContrast,
  language: Language = "zh",
): Amounts {
  const amount = (source: Source) =>
    decimalText(
      source in inputs
        ? equityMethodTransitionFieldText(inputs[source as EquityMethodTransitionField])
        : (expected[source as keyof EquityMethodTransitionExpectation] as string),
      language,
    );
  return rowSources.map((rows) => rows.map(([, source]) => amount(source)));
}

/** The two claim sentences under the tables. */
export const claims = () =>
  [...document.querySelectorAll(".emt-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".emt-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".emt-results")?.textContent ?? "";

/** Case b: FV0 11,000,000, the remaining cost below its share. */
export const bargainFairValue = () => type(input("acquisitionFairNetAssets"), "11000000");
/** Case d: P 1,800,000, proceeds below the carrying amount sold. */
export const lossProceeds = () => type(input("disposalProceeds"), "1800000");
/** r1: pd 40.01 leaves 19.99% — the whole-set rule remaining_below_influence. */
export const belowInfluence = () => type(input("disposedPercent"), "40.01");
/** r1′: pd 40 leaves exactly 20.00% — computed again. */
export const influenceEdge = () => type(input("disposedPercent"), "40");
/** P 2,600,000.001: three decimal places, `invalid` (a′). */
export const fractionalProceeds = () => type(input("disposalProceeds"), "2600000.001");
export const mendProceeds = () => type(input("disposalProceeds"), "2600000");
/** r cleared (n4, row i): `required`. */
export const clearReserveRate = () => type(input("reserveRate"), "");
export const mendReserveRate = () => type(input("reserveRate"), "10.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: Partial<EquityMethodTransitionSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as EquityMethodTransitionField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: EquityMethodTransitionContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** FA-42 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-42");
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
  expect(tables()).toEqual(noTables);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
