// FAMA-53 (D1174): helpers for the sales-mix page tests. The app, the stubbed ✦ endpoint and the
// panel's controls are FAMA-42's, imported from its support file; this adds the page, its fields
// by core path, the product rows, the result tables, a whole-input fill and MA-22's valid and
// invalid changes (task "异步事件表": C's mix 5 → 2; product 1's mix → 0; product 2's price →
// 1.234).
import type { SalesMixSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import type { salesMixEn } from "../src/sales-mix/sales-mix-labels-en.ts";
import { salesMixZh as zh } from "../src/sales-mix/sales-mix-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  held,
  type Reply,
  send,
  serve,
  settle,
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

export type Text = typeof zh | typeof salesMixEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-22`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/sales-mix${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["sm.title"], level: 2 });
  return fetcher;
}

/** The input for a core path, such as `fixedCosts` or `products.2.mix`. */
export const field = (path: string) =>
  document.getElementById(`sm-${path.replaceAll(".", "-")}`) as HTMLInputElement;
/** The message under a field, or undefined when it has none. */
export const issueOf = (path: string) =>
  document.getElementById(field(path).getAttribute("aria-describedby") ?? "")?.textContent;
export const rowCount = () =>
  document.querySelectorAll("section[aria-labelledby='sm-products'] tbody tr").length;
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
export const addButton = () => button(zh["sm.add"]);
export const removeButton = (n: number) => button(zh["sm.remove"].replace("{n}", `${n}`));
export const sampleButton = () => button(zh["sm.sample"]);

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["sm.explain"] }) as HTMLButtonElement;
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
/** MA-22 (after `before`) sent with answer A held, `change` made while pending, then A released. */
export async function answeredAfter(change: () => void, replies: Reply[] = [], before = () => {}) {
  const a = held("回答 A");
  const fetcher = await open("?sample=MA-22", [a.reply, ...replies]);
  before();
  await openAndSend(fetcher);
  change();
  await settle(a.release);
  expect(await screen.findByText("回答 A")).toBeTruthy();
  return fetcher;
}
export const stale = () => document.querySelector(".sm-stale")?.textContent ?? "";

const resultTables = () => [...document.querySelectorAll<HTMLTableElement>(".sm-table")];
/** The shown figure in the mix-unit row named `label`, e.g. `zh["sm.figure.compositeMargin"]`. */
export const figure = (label: string) =>
  resultTables()
    .flatMap((table) => [...table.querySelectorAll("tbody tr")])
    .find((row) => row.querySelector("th")?.textContent === label)
    ?.querySelector("td")?.textContent;
/** The shown figures of each product in the column headed `label`, or undefined without it. */
export function column(label: string) {
  for (const table of resultTables()) {
    const at = [...table.querySelectorAll("thead th")].findIndex((th) => th.textContent === label);
    if (at < 0) continue;
    return [...table.querySelectorAll("tbody tr")].map(
      (row) => row.querySelectorAll("td")[at]?.textContent,
    );
  }
  return undefined;
}
export const breakEvenRevenue = () => figure(zh["sm.figure.breakEvenRevenue"]);
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".sm-results")?.textContent ?? "";
/** The notes and figures in the accent colour. */
export const accented = () =>
  [...document.querySelectorAll(".sm-results .sm-emphasis")].map((node) => node.textContent);

/** Problems leave no result on the page and block a closed ✦. */
export function expectNoResult() {
  expect(figure(zh["sm.figure.compositeMargin"])).toBeUndefined();
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["sm.fixFields"]);
}

/** C's mix 5 → 2: the valid change (W 245.00 → 200.00); `restoreMix` puts it back. */
export const moveMix = () => type(field("products.2.mix"), "2");
export const restoreMix = () => type(field("products.2.mix"), "5");
/** Product 1's mix 2 → 0: the invalid change (`out_of_range`); `mendMix` puts it back. */
export const zeroMix = () => type(field("products.0.mix"), "0");
export const mendMix = () => type(field("products.0.mix"), "2");
/** Product 2's price 80.00 → 1.234: the other invalid change (`invalid`). */
export const badPrice = () => type(field("products.1.price"), "1.234");

/** Adds or removes products at the end until there are `count`. */
function resize(count: number) {
  while (rowCount() < count) fireEvent.click(addButton());
  while (rowCount() > count) fireEvent.click(removeButton(rowCount()));
}

/** Types a whole input into the form, as a student would. */
export function fill(input: SalesMixSampleInputs) {
  resize(input.products.length);
  input.products.forEach(({ price, variableCost, mix }, index) => {
    type(field(`products.${index}.price`), price);
    type(field(`products.${index}.variableCost`), variableCost);
    type(field(`products.${index}.mix`), mix);
  });
  type(field("fixedCosts"), input.fixedCosts);
  type(field("targetProfit"), input.targetProfit ?? "");
}
