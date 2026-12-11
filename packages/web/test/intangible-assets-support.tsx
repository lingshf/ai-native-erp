// FAMA-43 (D1129): helpers shared by the intangible assets page tests: the page in the app with
// two companies and a stubbed ✦ endpoint whose answers can be held back, the fields and ✦. The
// endpoint stub, the held answers and the panel controls come from the FAMA-42 helpers.
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.tsx";
import type { intangibleAssetsEn } from "../src/intangible/intangible-assets-labels-en.ts";
import { intangibleAssetsZh as zh } from "../src/intangible/intangible-assets-labels.ts";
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

export type Text = typeof zh | typeof intangibleAssetsEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-22`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/intangible-assets${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["intangible.title"] });
  return fetcher;
}

type FieldId =
  | "name"
  | "research"
  | "developmentExpensed"
  | "developmentCapitalised"
  | "lifeYears"
  | "startMonth"
  | "testYear"
  | "recoverable";

/** The input for `field`, or null while it is not shown (the test's two fields when unticked). */
export const field = (id: FieldId) =>
  document.getElementById(`intangible-${id}`) as HTMLInputElement | null;
export const input = (id: FieldId) => field(id) as HTMLInputElement;
export const tick = () =>
  screen.getByRole("checkbox", { name: zh["intangible.field.tested"] }) as HTMLInputElement;
/** The problem shown under `element`, if any. */
export const issueOf = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["intangible.explain"] }) as HTMLButtonElement;
export const stale = () => document.querySelector(".intangible-stale")?.textContent ?? "";
export const schedule = () => screen.queryByRole("table", { name: zh["intangible.schedule"] });
export const spending = () => screen.queryByRole("table", { name: zh["intangible.spending"] });
export const shownText = () => document.querySelector(".intangible")?.textContent ?? "";

/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}

/** A legal change: the life from 10 to 5 years (task "合法修改"). */
export const shortenLife = () => type(input("lifeYears"), "5");
/** An illegal change: the month the asset is ready for use to 13 (`out_of_range`). */
export const breakMonth = () => type(input("startMonth"), "13");
export const mendMonth = () => type(input("startMonth"), "4");
