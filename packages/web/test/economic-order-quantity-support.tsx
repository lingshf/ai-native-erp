// FAMA-49 (D1142): helpers for the economic order quantity page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields and MA-20's valid and invalid changes (task "入口、状态与键盘").
import { fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../src/App.tsx";
import type { economicOrderQuantityEn } from "../src/management/economic-order-quantity-labels-en.ts";
import { economicOrderQuantityZh as zh } from "../src/management/economic-order-quantity-labels.ts";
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

export type Text = typeof zh | typeof economicOrderQuantityEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-20`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/economic-order-quantity${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["eoq.title"] });
  return fetcher;
}

/** A field such as `leadDays`. */
export const field = (name: string) => document.getElementById(`eoq-${name}`) as HTMLInputElement;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["eoq.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".eoq-stale")?.textContent ?? "";
export const costs = () => document.querySelector<HTMLElement>(".eoq-costs-table");
export const shownText = () => document.querySelector(".eoq")?.textContent ?? "";

/** The cells of the annual cost row named `name`: Q's, then the custom size's when shown. */
export const costRow = (name: string) => {
  const table = costs();
  const rows = table ? within(table).getAllByRole("row") : [];
  const found = rows.find((each) => each.querySelector("th")?.textContent === name);
  return Array.from(found?.querySelectorAll("td") ?? [], (cell) => cell.textContent);
};
/** The annual cost table's column headings. */
export const costColumns = () =>
  Array.from(costs()?.querySelectorAll("thead th") ?? [], (cell) => cell.textContent);

/** Safety stock 30 → 0: a valid change of the business key. */
export const dropSafetyStock = () => type(field("safetyStock"), "0");
export const restoreSafetyStock = () => type(field("safetyStock"), "30");
/** A lead time of 400 days, longer than the year's 360 working days: `out_of_range`. */
export const breakLead = () => type(field("leadDays"), "400");
export const mendLead = () => type(field("leadDays"), "5");
