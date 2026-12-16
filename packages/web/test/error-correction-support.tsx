// FAMA-67 (D1263): helpers for the error-correction page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the effect table, a whole-input fill and the task's changes (task "异步事件表": B 800,000,
// case a; materiality 否, case c; C 500000.001, `invalid`; B cleared, `required`).
import type { ErrorCorrectionField } from "@erp/core/contracts/error-correction";
import type { ErrorCorrectionSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/error-correction/error-correction-inputs.tsx";
import type { errorCorrectionEn } from "../src/error-correction/error-correction-labels-en.ts";
import { errorCorrectionZh as zh } from "../src/error-correction/error-correction-labels.ts";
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

export type Text = typeof zh | typeof errorCorrectionEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-35`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/error-correction${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["erc.title"], level: 2 });
  return fetcher;
}

/** The field `name`: the materiality is a select, the others are text inputs. */
export const input = (name: ErrorCorrectionField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement | HTMLSelectElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: ErrorCorrectionField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["erc.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["erc.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".erc-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["erc.incomplete"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 前期差错更正的影响 as [item, amount] rows; empty without a result. */
export const effect = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["erc.effect"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The amount of row `at` (0 D, 1 T, 2 N, 3 R, 4 U). */
export const amount = (at: number) => effect()[at]?.[1];
/** The claim sentences under the table, in order. */
export const claims = () =>
  [...document.querySelectorAll(".erc-claim")].map((claim) => claim.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".erc-results")?.textContent ?? "";

/** B 800,000 (case a): the valid change; the prior profit is now understated. */
export const raiseRecorded = () => type(input("recordedExpense"), "800000.00");
/** Materiality 否 (case c): the valid change; the error is corrected in the current period. */
export const markImmaterial = () => type(input("material"), "no");
/** C 500000.001: three places, `invalid`. */
export const threePlaceCorrect = () => type(input("correctExpense"), "500000.001");
export const mendCorrect = () => type(input("correctExpense"), "500000.00");
/** B cleared: `required`. */
export const clearRecorded = () => type(input("recordedExpense"), "");
export const mendRecorded = () => type(input("recordedExpense"), "0.00");

/** Types a whole input into the form, as a student would; the materiality is chosen. */
export function fill(inputs: ErrorCorrectionSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as ErrorCorrectionField), value);
}
