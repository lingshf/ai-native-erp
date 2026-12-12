// FAMA-51 (D1166): helpers for the high-low page tests. The app, the stubbed ✦ endpoint and the
// panel's controls are FAMA-42's, imported from its support file; this adds the page, its fields
// by core path, the period rows, a whole-input fill and MA-21's valid and invalid changes (task
// "异步事件表": x0 6,500 → 8,000; period 1's activity → 7,000, a tie; period 2's cost → 1.234).
import { fireEvent, render, screen } from "@testing-library/react";
import type { HighLowSampleInputs } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import type { highLowEn } from "../src/high-low/high-low-labels-en.ts";
import { highLowZh as zh } from "../src/high-low/high-low-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { type Fetcher, type Reply, send, serve, type } from "./support-allocation-support.tsx";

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

export type Text = typeof zh | typeof highLowEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-21`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/high-low${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["hl.title"], level: 2 });
  return fetcher;
}

/** The input for a core path, such as `forecast` or `rows.2.cost`. */
export const field = (path: string) =>
  document.getElementById(`hl-${path.replaceAll(".", "-")}`) as HTMLInputElement;
/** The message under a field, or undefined when it has none. */
export const issueOf = (path: string) =>
  document.getElementById(field(path).getAttribute("aria-describedby") ?? "")?.textContent;
export const rowCount = () =>
  document.querySelectorAll("section[aria-labelledby='hl-periods'] tbody tr").length;
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
export const addButton = () => button(zh["hl.add"]);
export const removeButton = (n: number) => button(zh["hl.remove"].replace("{n}", `${n}`));

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["hl.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".hl-stale")?.textContent ?? "";
/** The shown figure in the breakdown row named `label`, e.g. `zh["hl.figure.fixedCost"]`. */
export const figure = (label: string) =>
  [...document.querySelectorAll(".hl-table tr")]
    .find((row) => row.querySelector("th")?.textContent === label)
    ?.querySelector("td")?.textContent;
export const fixedCost = () => figure(zh["hl.figure.fixedCost"]);
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".hl-results")?.textContent ?? "";
export const tieNote = () => document.querySelector(".hl-tie")?.textContent ?? "";

/** x0 6,500 → 8,000: the valid change (`withinRange` → `outsideRange`). */
export const moveForecast = () => type(field("forecast"), "8000");
/** Period 1's activity 4,000 → 7,000: a tie with period 4. */
export const breakTie = () => type(field("rows.0.activity"), "7000");
export const mendTie = () => type(field("rows.0.activity"), "4000");

/** Adds or removes periods at the end until there are `count`. */
function resize(count: number) {
  while (rowCount() < count) fireEvent.click(addButton());
  while (rowCount() > count) fireEvent.click(removeButton(rowCount()));
}

/** Types a whole input into the form, as a student would. */
export function fill(input: HighLowSampleInputs) {
  resize(input.rows.length);
  input.rows.forEach(({ activity, cost }, index) => {
    type(field(`rows.${index}.activity`), activity);
    type(field(`rows.${index}.cost`), cost);
  });
  type(field("forecast"), input.forecast ?? "");
}
