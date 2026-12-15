// FAMA-61 (D1233): helpers for the optimal cash balance page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the cost table, typing a whole input, and the task's valid and invalid changes (task
// "异步事件表": C0 → 30000, below with Δ 900.00; K → 0, `out_of_range`; C0 cleared, `required`).
import type { OptimalCashBalanceSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import type { optimalCashBalanceEn } from "../src/optimal-cash-balance/optimal-cash-balance-labels-en.ts";
import { optimalCashBalanceZh as zh } from "../src/optimal-cash-balance/optimal-cash-balance-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { prefer } from "./bank-reconciliation-support.ts";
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

export type Text = typeof zh | typeof optimalCashBalanceEn;
type AppComponent = typeof App;
type Field = keyof OptimalCashBalanceSampleInputs;

/** Renders the app on the page; `query` such as `?sample=MA-26`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/optimal-cash-balance${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["ocb.title"], level: 2 });
  return fetcher;
}

export const field = (key: Field) => document.getElementById(`ocb-${key}`) as HTMLInputElement;
/** The message under a field, or undefined when it has none. */
export const issueOf = (key: Field) =>
  document.getElementById(field(key).getAttribute("aria-describedby") ?? "")?.textContent;
/** "须在 {min} 到 {max} 之间。" as the page words it in Chinese. */
export const rangeIssue = (min: string, max: string) =>
  zh["ocb.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));

/** Types a whole input or a change into the form, as a student would, in Tab order. */
export function fill(change: Partial<OptimalCashBalanceSampleInputs>) {
  for (const [key, value] of Object.entries(change)) type(field(key as Field), value);
}

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ocb.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ocb-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["ocb.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The cost table: [label, optimal, current] for each row. */
export const figures = () =>
  [...document.querySelectorAll(".ocb-table tbody tr")].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
export const formula = () => document.querySelector(".ocb-formula")?.textContent;
/** Everything the results section shows, for the claim and the notes. */
export const shown = () => document.querySelector(".ocb-results")?.textContent ?? "";

/** C0 → 30,000.00: the valid change; below, Δ 900.00. */
export const halveBalance = () => type(field("currentBalance"), "30000");
/** K → 0: `out_of_range`. */
export const zeroRate = () => type(field("opportunityRate"), "0");
export const mendRate = () => type(field("opportunityRate"), "6.00");
/** C0 cleared: `required`. */
export const clearBalance = () => type(field("currentBalance"), "");
export const mendBalance = () => type(field("currentBalance"), "100000.00");
