// FAMA-64 (D1256): helpers for the held-for-sale page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the measurement table, a whole-input fill and the task's changes (task "异步事件表": FV1
// 480,000, case b; FV1 540000.001, `invalid`; I0 600,000.01, rb; C cleared, `required`).
import type { HeldForSaleField } from "@erp/core/contracts/held-for-sale";
import type { HeldForSaleSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/held-for-sale/held-for-sale-inputs.tsx";
import type { heldForSaleEn } from "../src/held-for-sale/held-for-sale-labels-en.ts";
import { heldForSaleZh as zh } from "../src/held-for-sale/held-for-sale-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

export { press } from "./bank-reconciliation-support.ts";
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

export type Text = typeof zh | typeof heldForSaleEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-33`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/held-for-sale${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["hfs.title"], level: 2 });
  return fetcher;
}

/** The field `name`. */
export const input = (name: HeldForSaleField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: HeldForSaleField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["hfs.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["hfs.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".hfs-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["hfs.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 持有待售资产的计量 as [item, amount] rows; empty without a result. */
export const measurement = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["hfs.measurement"]}"] tbody tr`)].map(
    (row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The amount of row `at` (0 BV … 6 R, 7 U, 8 CA1, 9 the allowance). */
export const amount = (at: number) => measurement()[at]?.[1];
/** Everything the results section shows. */
export const shown = () => document.querySelector(".hfs-results")?.textContent ?? "";
/** The whole-set rules the page explains, in order. */
export const ruleNotes = () =>
  [...document.querySelectorAll(".hfs-rules li")].map((note) => note.textContent);

/** FV1 480,000 (case b): the valid change; the remeasurement becomes impairment. */
export const lowerClosingValue = () => type(input("closingFairValue"), "480000.00");
/** FV1 540000.001: three places, `invalid`. */
export const threePlaceValue = () => type(input("closingFairValue"), "540000.001");
export const mendValue = () => type(input("closingFairValue"), "540000.00");
/** I0 600,000.01 (rb): `book_value_negative`. */
export const breakBookValue = () => type(input("priorImpairment"), "600000.01");
export const mendBookValue = () => type(input("priorImpairment"), "50000.00");
/** C cleared: `required`. */
export const clearCost = () => type(input("cost"), "");
export const mendCost = () => type(input("cost"), "1000000.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: HeldForSaleSampleInputs) {
  for (const [name, value] of Object.entries(inputs)) type(input(name as HeldForSaleField), value);
}
