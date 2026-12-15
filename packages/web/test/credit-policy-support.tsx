// FAMA-60 (D1232): helpers for the credit policy page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields by key ("variableCostRate", "current.sales"), the comparison table, typing a whole input
// or a change, and the task's valid and invalid changes (task "异步事件表": proposed C →
// 1,964,000.01, `keep`; current p → 50, `share_without_discount`; current S cleared, `required`).
import type { CreditPolicySampleChange } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import type { creditPolicyEn } from "../src/credit-policy/credit-policy-labels-en.ts";
import { creditPolicyZh as zh } from "../src/credit-policy/credit-policy-labels.ts";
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

export type Text = typeof zh | typeof creditPolicyEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-25`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/credit-policy${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["cp.title"], level: 2 });
  return fetcher;
}

/** A field by its key: a shared field's name, or "plan.name". */
export const field = (key: string) =>
  document.getElementById(`cp-${key.replace(".", "-")}`) as HTMLInputElement;
/** The message under a field, or undefined when it has none. */
export const issueOf = (key: string) =>
  document.getElementById(field(key).getAttribute("aria-describedby") ?? "")?.textContent;
/** "须在 {min} 到 {max} 之间。" as the page words it in Chinese. */
export const rangeIssue = (min: string, max: string) =>
  zh["cp.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));

/** A change's [key, text] pairs in Tab order: the shared rates, then each plan's fields. */
export function entriesOf({ current, proposed, ...shared }: CreditPolicySampleChange) {
  const planEntries = (plan: string, values: object = {}) =>
    Object.entries(values).map(([name, value]): [string, string] => [`${plan}.${name}`, value]);
  return [
    ...Object.entries(shared),
    ...planEntries("current", current),
    ...planEntries("proposed", proposed),
  ] as [string, string][];
}
/** Types a whole input or a change into the form, as a student would, in Tab order. */
export function fill(change: CreditPolicySampleChange) {
  for (const [key, value] of entriesOf(change)) type(field(key), value);
}

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["cp.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".cp-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["cp.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The comparison table: [label, current, proposed, difference] for each row. */
export const figures = () =>
  [...document.querySelectorAll(".cp-table tbody tr")].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** Everything the results section shows, for the claim and the notes. */
export const shown = () => document.querySelector(".cp-results")?.textContent ?? "";

/** Proposed C → 1,964,000.01: the valid change; Δ −0.01, keep. */
export const raiseCost = () => type(field("proposed.collectionCost"), "1964000.01");
/** Current p → 50 with no discount: `share_without_discount`. */
export const shareWithoutDiscount = () => type(field("current.discountShare"), "50");
export const mendShare = () => type(field("current.discountShare"), "0.00");
/** Current S cleared: `required`. */
export const clearSales = () => type(field("current.sales"), "");
export const mendSales = () => type(field("current.sales"), "24000000.00");
