// FAMA-46 (D1135): helpers for the earnings per share page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields and FA-23's valid and invalid changes (task "异步事件 × 状态表").
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.tsx";
import type { earningsPerShareEn } from "../src/earnings/earnings-per-share-labels-en.ts";
import { earningsPerShareZh as zh } from "../src/earnings/earnings-per-share-labels.ts";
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

export type Text = typeof zh | typeof earningsPerShareEn;
type AppComponent = typeof App;
type List = "changes" | "options" | "convertibles";

/** Renders the app on the page; `query` such as `?sample=FA-23`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/earnings-per-share${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["eps.title"] });
  return fetcher;
}

/** A head field such as `profit`. */
export const head = (name: "profit" | "preferredDividends" | "openingShares") =>
  document.getElementById(`eps-${name}`) as HTMLInputElement;
/** Row `index`'s (0-based) field of `list`, e.g. `field("options", 0, "averagePrice")`. */
export const field = (list: List, index: number, name: string) =>
  document.getElementById(`eps-${list}-${index}-${name}`) as HTMLInputElement;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["eps.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".eps-stale")?.textContent ?? "";
export const figuresTable = () => document.querySelector(".eps-table");
/** The shown figure in the row named `label`, e.g. `zh["eps.figure.diluted"]` (the trials' last row). */
export const figure = (label: string) =>
  [...document.querySelectorAll(".eps-table tr")]
    .find((row) => row.querySelector("th")?.textContent === label)
    ?.querySelector("td")?.textContent;
export const diluted = () => figure(zh["eps.figure.diluted"]);

/** O1's average price 7.00, below its exercise price: a valid change; diluted 0.88 → 0.90. */
export const lowerAverage = () => type(field("options", 0, "averagePrice"), "7.00");
export const restoreAverage = () => type(field("options", 0, "averagePrice"), "10.00");
/** C1's shares 0: out of range, a field issue. */
export const breakShares = () => type(field("convertibles", 0, "shares"), "0");
export const mendShares = () => type(field("convertibles", 0, "shares"), "2000000");
