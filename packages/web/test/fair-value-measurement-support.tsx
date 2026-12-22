// FAMA-82 (D1321): helpers for the fair-value-measurement page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields, the two result tables and the entry, the field-naming reasons (D1280 ②), the
// whole-set rule texts (as MA-37's), a whole-input fill, the no-result check and the task's
// changes (task "异步事件表": principal market A, case a; TA 1, case c; TA 2, case d; PA 26.001,
// `invalid`; PB cleared, `required`, row i).
import type { FairValueMeasurementField } from "@erp/core/contracts/fair-value-measurement";
import type {
  FairValueMeasurementContrast,
  FairValueMeasurementSampleInputs,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/fair-value-measurement/fair-value-measurement-inputs.tsx";
import type { fairValueMeasurementEn } from "../src/fair-value-measurement/fair-value-measurement-labels-en.ts";
import { fairValueMeasurementZh as zh } from "../src/fair-value-measurement/fair-value-measurement-labels.ts";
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

export type Text = typeof zh | typeof fairValueMeasurementEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-40`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/fair-value-measurement${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["fvm.title"], level: 2 });
  return fetcher;
}

/** The control of field `name`: the principal market's select or an amount's text input. */
export const input = (name: FairValueMeasurementField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: FairValueMeasurementField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["fvm.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["fvm.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".fvm-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: FairValueMeasurementField, t: Text = zh) =>
  t["fvm.fixField"].replace("{field}", t[`fvm.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: FairValueMeasurementField, t: Text = zh) =>
  t["fvm.missingField"].replace("{field}", t[`fvm.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".fvm-results .fvm-note")?.textContent;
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

/** A result table's body as rows of cell texts; empty when it is not shown. */
const table = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** 两个市场的比较 as [item, A, B] rows. */
export const comparison = (t: Text = zh) => table(t["fvm.comparison"]);
/** 计量结果 as [item, value] rows. */
export const measurement = (t: Text = zh) => table(t["fvm.measurement"]);

const comparisonKeys = [
  "fvm.row.price",
  "fvm.row.transactionCost",
  "fvm.row.transportCost",
  "fvm.row.net",
  "fvm.row.priceLessTransport",
] as const;
/** The comparison rows with these [A, B] values, in the table's order. */
export const comparisonOf = (values: readonly (readonly [string, string])[], t: Text = zh) =>
  comparisonKeys.map((key, at) => [t[key], ...(values[at] ?? [])]);
/** The measurement rows: the market used, its basis and the fair value. */
export const measurementOf = (
  market: "A" | "B",
  basis: "principal" | "mostAdvantageous",
  fairValue: string,
  t: Text = zh,
) => [
  [t["fvm.row.market"], t[`fvm.market.${market}`]],
  [t["fvm.row.basis"], t[`fvm.basis.${basis}`]],
  [t["fvm.row.fairValue"], fairValue],
];

/** FA-40's comparison: P, T, C, N and F for markets A and B. */
export const sampleComparison = comparisonOf([
  ["26.00", "25.00"],
  ["3.00", "1.00"],
  ["2.00", "2.00"],
  ["21.00", "22.00"],
  ["24.00", "23.00"],
]);
/** FA-40's measurement: market B, most advantageous, 23.00. */
export const sampleMeasurement = measurementOf("B", "mostAdvantageous", "23.00");
/** Case a's measurement: market A, principal, 24.00. */
export const principalMeasurement = measurementOf("A", "principal", "24.00");

/** The claim sentence under the tables. */
export const claims = () =>
  [...document.querySelectorAll(".fvm-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".fvm-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".fvm-results")?.textContent ?? "";

/** Case a: market A is the principal market. */
export const choosePrincipalA = () => type(input("principalMarket"), "A");
/** Back to no principal market. */
export const chooseNone = () => type(input("principalMarket"), "none");
/** Case c: TA 1, market A nets more. */
export const cheaperA = () => type(input("transactionCostA"), "1");
/** Case d: TA 2, the nets tie with no principal market — the whole-set rule. */
export const tieMarkets = () => type(input("transactionCostA"), "2");
/** PA 26.001: three decimal places, `invalid` (a′). */
export const fractionalPrice = () => type(input("priceA"), "26.001");
export const mendPrice = () => type(input("priceA"), "26");
/** PB cleared (n4, row i): `required`. */
export const clearPriceB = () => type(input("priceB"), "");
export const mendPriceB = () => type(input("priceB"), "25.00");

/** Types a whole input into the form, as a student would; the market is chosen in its select. */
export function fill(inputs: FairValueMeasurementSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as FairValueMeasurementField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: FairValueMeasurementContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** FA-40 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-40");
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
  expect(comparison()).toEqual([]);
  expect(measurement()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
