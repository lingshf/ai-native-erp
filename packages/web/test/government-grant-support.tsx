// FAMA-52 (D1173): helpers for the government-grant page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// four fields, the year table, a whole-input fill and FA-26's valid and invalid changes (task
// "异步事件表": n 10 → 7; G → 1,200,000.01, `grant_exceeds`; C → 1.234, `invalid`).
import type { GovernmentGrantSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.tsx";
import type { governmentGrantEn } from "../src/government-grant/government-grant-labels-en.ts";
import { governmentGrantZh as zh } from "../src/government-grant/government-grant-labels.ts";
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

export type Text = typeof zh | typeof governmentGrantEn;
type AppComponent = typeof App;
type Field = keyof GovernmentGrantSampleInputs;
const FIELDS: readonly Field[] = ["cost", "residual", "life", "grant"];

/** Renders the app on the page; `query` such as `?sample=FA-26`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/government-grants${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["gg.title"], level: 2 });
  return fetcher;
}

export const field = (name: Field) => document.getElementById(`gg-${name}`) as HTMLInputElement;
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: Field) =>
  document.getElementById(field(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["gg.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".gg-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;

const tableRows = () => [...document.querySelectorAll(".gg-table tr")];
/** The shown amounts of the row headed `label` (`第 1 年`, `合计`), or undefined. */
export function rowOf(label: string) {
  const row = tableRows().find((each) => each.querySelector("th")?.textContent === label);
  return row && [...row.querySelectorAll("td")].map((cell) => cell.textContent);
}
export const yearOf = (n: number, t: Text = zh) => rowOf(t["gg.yearN"].replace("{n}", `${n}`));
export const yearCount = () => document.querySelectorAll(".gg-table tbody tr").length;
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".gg-results")?.textContent ?? "";

/** n 10 → 7: the valid change. */
export const shorten = () => type(field("life"), "7");
/** G → 1,200,000.01: more than C − R (`grant_exceeds`). */
export const overGrant = () => type(field("grant"), "1200000.01");
export const mendGrant = () => type(field("grant"), "600000.00");

/** Types a whole input into the form, as a student would. */
export function fill(input: GovernmentGrantSampleInputs) {
  for (const name of FIELDS) type(field(name), input[name]);
}
