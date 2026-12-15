// FAMA-57 (D1213): helpers for the economic value added page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields, the figures table, a whole-input fill and the task's valid and invalid changes
// (task "异步事件表": W → 15.00, destroyed; C → 100,000,000.00, `capital_not_positive`;
// T → 50.01, `out_of_range`; NI cleared, `required`).
import type { EconomicValueAddedField } from "@erp/core/contracts/economic-value-added";
import type { EconomicValueAddedSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import type { economicValueAddedEn } from "../src/economic-value-added/economic-value-added-labels-en.ts";
import { economicValueAddedZh as zh } from "../src/economic-value-added/economic-value-added-labels.ts";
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

export type Text = typeof zh | typeof economicValueAddedEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-24`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/economic-value-added${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["eva.title"], level: 2 });
  return fetcher;
}

export const field = (name: EconomicValueAddedField) =>
  document.getElementById(`eva-${name}`) as HTMLInputElement;
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: EconomicValueAddedField) =>
  document.getElementById(field(name).getAttribute("aria-describedby") ?? "")?.textContent;
/** "须在 {min} 到 {max} 之间。" as the page words it in Chinese. */
export const rangeIssue = (min: string, max: string) =>
  zh["eva.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["eva.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".eva-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["eva.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The figures table: [label, amount] for each row, ROIC last. */
export const figures = () =>
  [...document.querySelectorAll(".eva-table tbody tr")].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The amount shown beside `label`, or undefined. */
export const figureOf = (label: string) => figures().find(([row]) => row === label)?.[1];
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".eva-results")?.textContent ?? "";

/** W → 15.00: the valid change; EVA −1,000,000.00, value destroyed. */
export const raiseRate = () => type(field("costRate"), "15.00");
/** C → 100,000,000.00: `capital_not_positive`. */
export const capitalNotPositive = () => type(field("construction"), "100000000.00");
export const mendConstruction = () => type(field("construction"), "10000000.00");
/** T → 50.01: `out_of_range`. */
export const taxTooHigh = () => type(field("taxRate"), "50.01");
/** NI cleared: `required`. */
export const clearProfit = () => type(field("netProfit"), "");
export const mendProfit = () => type(field("netProfit"), "8000000.00");

/** Types a whole input into the form, as a student would, in Tab order. */
export function fill(input: EconomicValueAddedSampleInputs) {
  for (const [name, value] of Object.entries(input))
    type(field(name as EconomicValueAddedField), value);
}
