// FAMA-50 (D1149): helpers for the borrowing costs page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields by core path, its two row lists, a whole-input fill and FA-25's valid and invalid changes
// (task "异步事件表": untick "abnormal", row 3's month 9 → 13).
import { fireEvent, render, screen } from "@testing-library/react";
import type { BorrowingCostsSampleInputs } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import type { borrowingCostsEn } from "../src/borrowing-costs/borrowing-costs-labels-en.ts";
import { borrowingCostsZh as zh } from "../src/borrowing-costs/borrowing-costs-labels.ts";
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

export type Text = typeof zh | typeof borrowingCostsEn;
export type RowList = "general" | "expenditures";
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-25`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/borrowing-costs${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["bc.title"], level: 2 });
  return fetcher;
}

/** The input for a core path, such as `end`, `specific.idleYield` or `expenditures.2.month`. */
export const field = (path: string) =>
  document.getElementById(`bc-${path.replaceAll(".", "-")}`) as HTMLInputElement;
/** The message under a field, or undefined when it has none. */
export const issueOf = (path: string) =>
  document.getElementById(field(path).getAttribute("aria-describedby") ?? "")?.textContent;
export const rowCount = (list: RowList) =>
  document.querySelectorAll(`section[aria-labelledby='bc-${list}'] tbody tr`).length;
export const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
export const addButton = (list: RowList) =>
  document.getElementById(`bc-${list}-add`) as HTMLButtonElement;
export const removeButton = (list: RowList, n: number) =>
  button(
    (list === "general" ? zh["bc.removeGeneral"] : zh["bc.removeExpenditure"]).replace(
      "{n}",
      `${n}`,
    ),
  );
export const abnormal = (t: Text = zh) =>
  screen.getByRole("checkbox", { name: t["bc.abnormal"] }) as HTMLInputElement;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["bc.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".bc-stale")?.textContent ?? "";
/** The shown figure in the row named `label`, e.g. `zh["bc.figure.totalCapitalised"]`. */
export const figure = (label: string) =>
  [...document.querySelectorAll(".bc-table tr")]
    .find((row) => row.querySelector("th")?.textContent === label)
    ?.querySelector("td")?.textContent;
export const totalCapitalised = () => figure(zh["bc.figure.totalCapitalised"]);
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".bc-results")?.textContent ?? "";

/** Ticks or unticks "abnormal"; unticking FA-25 is the valid change, case 1 → 2′ (no suspension). */
export const toggleAbnormal = () => fireEvent.click(abnormal());
/** Row 3's month 9 → 13: `out_of_range`, a field issue. */
export const breakMonth = () => type(field("expenditures.2.month"), "13");
export const mendMonth = () => type(field("expenditures.2.month"), "9");

/** Adds or removes rows at the end of a list until it has `count`. */
function resize(list: RowList, count: number) {
  while (rowCount(list) < count) fireEvent.click(addButton(list));
  while (rowCount(list) > count) fireEvent.click(removeButton(list, rowCount(list)));
}

/** Types a whole input into the form, as a student would. */
export function fill(input: BorrowingCostsSampleInputs) {
  type(field("start"), input.start);
  type(field("end"), input.end);
  type(field("interruption.from"), input.interruption?.from ?? "");
  type(field("interruption.to"), input.interruption?.to ?? "");
  if (abnormal().checked !== (input.interruption?.abnormal ?? false)) toggleAbnormal();
  for (const key of ["principal", "rate", "idleYield"] as const)
    type(field(`specific.${key}`), input.specific[key]);
  resize("general", input.general.length);
  input.general.forEach(({ principal, rate }, index) => {
    type(field(`general.${index}.principal`), principal);
    type(field(`general.${index}.rate`), rate);
  });
  resize("expenditures", input.expenditures.length);
  input.expenditures.forEach(({ month, amount }, index) => {
    type(field(`expenditures.${index}.month`), month);
    type(field(`expenditures.${index}.amount`), amount);
  });
}
