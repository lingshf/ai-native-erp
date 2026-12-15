// FAMA-59 (D1225): helpers for the debt restructuring page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields and method, the four tables, a whole-input fill and the task's valid and invalid changes
// (task "异步事件表": K 1,050,000 turns the debtor's gain into a loss; A 1,000,000.01,
// `allowance_over_balance`; B cleared, `required`).
import type { DebtRestructuringField } from "@erp/core/contracts/debt-restructuring";
import type { DebtRestructuringSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/debt-restructuring/debt-restructuring-inputs.tsx";
import type { debtRestructuringEn } from "../src/debt-restructuring/debt-restructuring-labels-en.ts";
import { debtRestructuringZh as zh } from "../src/debt-restructuring/debt-restructuring-labels.ts";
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

export type Text = typeof zh | typeof debtRestructuringEn;
type AppComponent = typeof App;
type Method = DebtRestructuringSampleInputs["method"];

/** Renders the app on the page; `query` such as `?sample=FA-30`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/debt-restructuring${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["dr.title"], level: 2 });
  return fetcher;
}

export const field = (name: DebtRestructuringField) =>
  document.getElementById(fieldId(name)) as HTMLInputElement | null;
/** The field `name`, which the test expects to be shown. */
export const input = (name: DebtRestructuringField) => {
  const found = field(name);
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: DebtRestructuringField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;
/** "须在 {min} 到 {max} 之间。" as the page words it in Chinese. */
export const rangeIssue = (min: string, max: string) =>
  zh["dr.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));

/** The method's radio, by its words. */
export const radio = (method: Method, t: Text = zh) =>
  screen.getByRole("radio", { name: t[`dr.method.${method}`] }) as HTMLInputElement;
/** Chooses `method` from the focused radio group, as the arrow keys do in a browser. */
export function choose(method: Method) {
  radio(method).focus();
  fireEvent.click(radio(method));
}

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["dr.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".dr-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["dr.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

const cells = (table: Element | null) =>
  [...(table?.querySelectorAll("tbody tr") ?? [])].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const tableNamed = (name: string) => document.querySelector(`table[aria-label="${name}"]`);
/** A side's figures as [item, amount] rows; empty while there is no result. */
export const figures = (side: "creditor" | "debtor", t: Text = zh) =>
  cells(tableNamed(t[`dr.${side}`]));
/** A side's entry preview as [Dr/Cr, account, amount] lines. */
export const entries = (side: "creditor" | "debtor", t: Text = zh) =>
  cells(tableNamed(t[`dr.entries.${side}`]));
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".dr-results")?.textContent ?? "";
/** The two claim notes, creditor first, as the page shows them. */
export const claimNotes = () =>
  [...document.querySelectorAll(".dr-side .dr-note")].map((note) => note.textContent);
export const emphasised = () =>
  [...document.querySelectorAll(".dr-emphasis")].map((note) => note.textContent);

/** K 1,050,000: the valid change; the debtor's gain turns into a loss of 50,000.00. */
export const debtorLoses = () => type(input("inventoryCarrying"), "1050000.00");
/** A 1,000,000.01: `allowance_over_balance`. */
export const overAllow = () => type(input("allowance"), "1000000.01");
export const mendAllowance = () => type(input("allowance"), "100000.00");
/** B cleared: `required`. */
export const clearBalance = () => type(input("balance"), "");
export const mendBalance = () => type(input("balance"), "1000000.00");

/** Types a whole input into the form, as a student would: the method, then its fields. */
export function fill({ method, ...fields }: DebtRestructuringSampleInputs) {
  choose(method);
  for (const [name, value] of Object.entries(fields))
    type(input(name as DebtRestructuringField), value);
}
