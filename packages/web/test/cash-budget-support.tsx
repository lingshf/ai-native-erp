// FAMA-47 (D1136): helpers for the cash budget page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields and MA-19's valid and invalid changes (task "入口与状态").
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.tsx";
import type { cashBudgetEn } from "../src/management/cash-budget-labels-en.ts";
import { cashBudgetZh as zh } from "../src/management/cash-budget-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { type Fetcher, type Reply, send, serve, type } from "./support-allocation-support.tsx";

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

export type Text = typeof zh | typeof cashBudgetEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-19`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/cash-budget${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["cash.title"] });
  return fetcher;
}

/** A single field such as `minimumCash`, or quarter `k` (0-based) of a quarterly one. */
export const field = (name: string, k?: number) =>
  document.getElementById(
    k === undefined ? `cash-${name}` : `cash-${name}-${k}`,
  ) as HTMLInputElement;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["cash.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".cash-stale")?.textContent ?? "";
export const budget = () => document.querySelector(".cash-table");
export const shownText = () => document.querySelector(".cash")?.textContent ?? "";

/** The minimum balance raised to 60,000 (case 2): a valid change of the business key. */
export const raiseMinimum = () => type(field("minimumCash"), "60000");
export const restoreMinimum = () => type(field("minimumCash"), "40000");
/** A borrowing unit of zero: `out_of_range`, a field issue. */
export const breakUnit = () => type(field("borrowUnit"), "0");
export const mendUnit = () => type(field("borrowUnit"), "10000");
