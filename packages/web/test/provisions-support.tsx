// FAMA-48 (D1141): helpers for the provisions page tests. The app, the stubbed ✦ endpoint and the
// panel's controls are FAMA-42's, imported from its support file; this adds the page, its fields
// and FA-24's valid and invalid changes (task "异步事件表": p 90 → 40, row 3's probability 5 → 4).
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.tsx";
import type { provisionsEn } from "../src/provisions/provisions-labels-en.ts";
import { provisionsZh as zh } from "../src/provisions/provisions-labels.ts";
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

export type Text = typeof zh | typeof provisionsEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-24`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/provisions${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["prov.title"] });
  return fetcher;
}

/** A field of the form itself, such as `likelihood` or `low`. */
export const input = (name: string) => document.getElementById(`prov-${name}`) as HTMLInputElement;
/** Row `index`'s (0-based) amount or probability: row keys are not positions, so by position. */
export const outcome = (index: number, name: "amount" | "probability") =>
  document.querySelectorAll<HTMLInputElement>(`.prov-outcomes input[id$='-${name}']`)[index];
export const rowCount = () => document.querySelectorAll(".prov-outcomes tbody tr").length;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["prov.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".prov-stale")?.textContent ?? "";
/** The shown figure in the row named `label`, e.g. `zh["prov.figure.carrying"]`. */
export const figure = (label: string) =>
  [...document.querySelectorAll(".prov-table tr")]
    .find((row) => row.querySelector("th")?.textContent === label)
    ?.querySelector("td")?.textContent;
export const carrying = () => figure(zh["prov.figure.carrying"]);
export const tier = () => document.querySelector(".prov-tier")?.className;

/** The likelihood 90 → 40: a valid change, recognised → disclosed. */
export const disclose = () => type(input("likelihood"), "40");
export const recognise = () => type(input("likelihood"), "90");
/** Row 3's probability 5 → 4: the probabilities add up to 99, a field issue. */
export const breakSum = () => type(outcome(2, "probability"), "4");
export const mendSum = () => type(outcome(2, "probability"), "5");
