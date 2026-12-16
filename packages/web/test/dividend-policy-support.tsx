// FAMA-68 (D1265): helpers for the dividend-policy page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the comparison table, a whole-input fill and the task's changes (task "异步事件表": NI
// 1,000,000, case a; p 0, case h; NI 2000000.001, `invalid`; NI cleared, `required`).
import type { DividendPolicyField } from "@erp/core/contracts/dividend-policy";
import type { DividendPolicySampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/dividend-policy/dividend-policy-inputs.tsx";
import type { dividendPolicyEn } from "../src/dividend-policy/dividend-policy-labels-en.ts";
import { dividendPolicyZh as zh } from "../src/dividend-policy/dividend-policy-labels.ts";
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

export type Text = typeof zh | typeof dividendPolicyEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-28`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/dividend-policy${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["dvp.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: DividendPolicyField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: DividendPolicyField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["dvp.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["dvp.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".dvp-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["dvp.incomplete"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 股利政策对比 as [item, amount] rows; empty without a result. */
export const comparison = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["dvp.comparison"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The amount of row `at` (0 E, 1 Dr, 2 Rr, 3 Xr, 4 Dp, 5 Rp, 6 Δ). */
export const amount = (at: number) => comparison()[at]?.[1];
/** The claim sentences under the table, in order. */
export const claims = () =>
  [...document.querySelectorAll(".dvp-claim")].map((claim) => claim.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".dvp-results")?.textContent ?? "";

/** NI 1,000,000 (case a): the valid change; the residual policy now pays nothing. */
export const lowerIncome = () => type(input("netIncome"), "1000000");
/** p 0 (case h, after a): the valid change; both policies now pay the same. */
export const noPayout = () => type(input("payoutRatio"), "0");
/** NI 2000000.001: three places, `invalid`. */
export const threePlaceIncome = () => type(input("netIncome"), "2000000.001");
export const mendIncome = () => type(input("netIncome"), "2000000.00");
/** NI cleared: `required`. */
export const clearIncome = () => type(input("netIncome"), "");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: DividendPolicySampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as DividendPolicyField), value);
}
