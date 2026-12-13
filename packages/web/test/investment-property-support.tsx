// FAMA-54 (D1183): helpers for the investment-property page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields and fair value cells, the year table, a whole-input fill and FA-27's valid and invalid
// changes (task "异步事件表": FV_3 → 7,000,000.00; m → 21, `out_of_range`; FV_1 → 1.234,
// `invalid`; n → 2, `years_exceed_life`).
import type { InvestmentPropertySampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import type { investmentPropertyEn } from "../src/investment-property/investment-property-labels-en.ts";
import { investmentPropertyZh as zh } from "../src/investment-property/investment-property-labels.ts";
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

export type Text = typeof zh | typeof investmentPropertyEn;
type AppComponent = typeof App;
/** A scalar field, or the k-th fair value cell counted from 0. */
export type Field = "cost" | "residual" | "life" | "years" | `fairValues.${number}`;

/** Renders the app on the page; `query` such as `?sample=FA-27`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/investment-property${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["ip.title"], level: 2 });
  return fetcher;
}

export const field = (name: Field) =>
  document.getElementById(`ip-${name.replace(".", "-")}`) as HTMLInputElement;
export const fairValue = (k: number) => field(`fairValues.${k - 1}`);
/** Every fair value cell's text, in order. */
export const fairValues = () =>
  [...document.querySelectorAll<HTMLInputElement>("input[id^='ip-fairValues-']")].map(
    (cell) => cell.value,
  );
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: Field) =>
  document.getElementById(field(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ip.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ip-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by the problem again and a click opens nothing. */
export function expectReblocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["ip.fixFields"]);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

const tableRows = () => [...document.querySelectorAll(".ip-table tr")];
/** The shown amounts of the row headed `label` (`第 1 年`, `合计`), or undefined. */
export function rowOf(label: string) {
  const row = tableRows().find((each) => each.querySelector("th")?.textContent === label);
  return row && [...row.querySelectorAll("td")].map((cell) => cell.textContent);
}
export const yearOf = (n: number, t: Text = zh) => rowOf(t["ip.yearN"].replace("{n}", `${n}`));
export const yearCount = () => document.querySelectorAll(".ip-table tbody tr").length;
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".ip-results")?.textContent ?? "";

/** FV_3 11,200,000.00 → 7,000,000.00: the valid change; the cumulative turns `fvLower`. */
export const lowerEnd = () => type(fairValue(3), "7000000.00");
/** m → 21: `out_of_range`. */
export const tooManyYears = () => type(field("years"), "21");
export const mendYears = () => type(field("years"), "3");
/** n → 2 with m = 3: `years_exceed_life`. */
export const shortLife = () => type(field("life"), "2");
export const mendLife = () => type(field("life"), "20");

/** Types a whole input into the form, as a student would: m first, then each fair value. */
export function fill(input: InvestmentPropertySampleInputs) {
  type(field("cost"), input.cost);
  type(field("residual"), input.residual);
  type(field("life"), input.life);
  type(field("years"), `${input.fairValues.length}`);
  for (const [at, value] of input.fairValues.entries()) type(fairValue(at + 1), value);
}
