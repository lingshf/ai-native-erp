// FAMA-44 (D1130): helpers for the joint products page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields and MA-18's valid and invalid changes (task "异步事件 × 状态表").
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.tsx";
import type { jointProductsEn } from "../src/management/joint-products-labels-en.ts";
import { jointProductsZh as zh } from "../src/management/joint-products-labels.ts";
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

export type Text = typeof zh | typeof jointProductsEn;
type AppComponent = typeof App;
type NumberField = "quantity" | "splitPrice" | "furtherCost" | "finalPrice";

/** Renders the app on the page; `query` such as `?sample=MA-18`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/joint-products${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["joint.title"] });
  return fetcher;
}

export const jointCost = () => document.getElementById("joint-cost") as HTMLInputElement;
/** Product `j`'s (0-based) number field. */
export const field = (j: number, name: NumberField) =>
  document.getElementById(`joint-j${j}-${name}`) as HTMLInputElement;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["joint.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".joint-stale")?.textContent ?? "";
export const comparison = () => document.querySelector(".joint-table");
export const shownText = () => document.querySelector(".joint")?.textContent ?? "";

/** The joint cost doubled: a valid change of the business key. */
export const doubleCost = () => type(jointCost(), "240000");
export const restoreCost = () => type(jointCost(), "120000");
/** J1's price after processing emptied: `further_incomplete`, a field issue. */
export const breakFurther = () => type(field(0, "finalPrice"), "");
export const mendFurther = () => type(field(0, "finalPrice"), "28");
