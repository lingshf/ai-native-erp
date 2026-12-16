// FAMA-66 (D1261): helpers for the subsequent-events page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the effect table, a whole-input fill and the task's changes (task "异步事件表": S 600,000,
// case a; E 否, case c; S 1000000.001, `invalid`; P0 cleared, `required`).
import type { SubsequentEventsField } from "@erp/core/contracts/subsequent-events";
import type { SubsequentEventsSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/subsequent-events/subsequent-events-inputs.tsx";
import type { subsequentEventsEn } from "../src/subsequent-events/subsequent-events-labels-en.ts";
import { subsequentEventsZh as zh } from "../src/subsequent-events/subsequent-events-labels.ts";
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

export type Text = typeof zh | typeof subsequentEventsEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-34`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/subsequent-events${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["sev.title"], level: 2 });
  return fetcher;
}

/** The field `name`: E is a select, the others are text inputs. */
export const input = (name: SubsequentEventsField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement | HTMLSelectElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: SubsequentEventsField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["sev.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["sev.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".sev-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["sev.incomplete"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 日后调整事项对报告年度的影响 as [item, amount] rows; empty without a result. */
export const effect = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["sev.effect"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The amount of row `at` (0 D, 1 T, 2 N, 3 R, 4 U). */
export const amount = (at: number) => effect()[at]?.[1];
/** The claim sentences under the table, in order. */
export const claims = () =>
  [...document.querySelectorAll(".sev-claim")].map((claim) => claim.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".sev-results")?.textContent ?? "";

/** S 600,000 (case a): the valid change; the loss now decreases. */
export const lowerSettlement = () => type(input("settlement"), "600000.00");
/** E 否 (case c): the valid change; the event becomes non-adjusting. */
export const notExisted = () => type(input("conditionExisted"), "no");
/** S 1000000.001: three places, `invalid`. */
export const threePlaceSettlement = () => type(input("settlement"), "1000000.001");
export const mendSettlement = () => type(input("settlement"), "1000000.00");
/** P0 cleared: `required`. */
export const clearProvision = () => type(input("recognisedProvision"), "");
export const mendProvision = () => type(input("recognisedProvision"), "800000.00");

/** Types a whole input into the form, as a student would; E is chosen. */
export function fill(inputs: SubsequentEventsSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as SubsequentEventsField), value);
}
