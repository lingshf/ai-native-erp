// FAMA-55 (D1192): helpers for the asset group impairment page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields and asset rows, the summary and allocation table, a whole-input fill and FA-28's
// valid and invalid changes (task "异步事件表": PV → 6,000,000.00; k → 6, `out_of_range`; NF_1 →
// 1.234, `invalid`; CA_2 cleared, `required`).
import type { AssetGroupImpairmentSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import type { assetGroupImpairmentEn } from "../src/asset-group-impairment/asset-group-impairment-labels-en.ts";
import { assetGroupImpairmentZh as zh } from "../src/asset-group-impairment/asset-group-impairment-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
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

export type Text = typeof zh | typeof assetGroupImpairmentEn;
type AppComponent = typeof App;
/** A scalar field, or asset i's cell counted from 0. */
export type Field =
  | "goodwill"
  | "groupNetFairValue"
  | "valueInUse"
  | "count"
  | `assets.${number}.${"carrying" | "netFairValue"}`;

/** Renders the app on the page; `query` such as `?sample=FA-28`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/asset-group-impairment${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["agi.title"], level: 2 });
  return fetcher;
}

export const field = (name: Field) =>
  document.getElementById(`agi-${name.replaceAll(".", "-")}`) as HTMLInputElement;
export const carrying = (n: number) => field(`assets.${n - 1}.carrying`);
export const netFairValue = (n: number) => field(`assets.${n - 1}.netFairValue`);
/** Every asset row's [carrying, net fair value] text, in order. */
export const assetValues = () =>
  [...document.querySelectorAll<HTMLInputElement>("input[id$='-carrying']")].map((cell) => [
    cell.value,
    (document.getElementById(cell.id.replace("carrying", "netFairValue")) as HTMLInputElement)
      .value,
  ]);
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: Field) =>
  document.getElementById(field(name).getAttribute("aria-describedby") ?? "")?.textContent;
/** "须在 {min} 到 {max} 之间。" as the page words it in Chinese. */
export const rangeIssue = (min: string, max: string) =>
  zh["agi.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["agi.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".agi-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by the problem again and a click opens nothing. */
export function expectReblocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["agi.fixFields"]);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The cells of asset n's allocation row: carrying, floor, loss, after and the limit mark. */
export function assetRow(n: number) {
  const row = document.querySelectorAll(".agi-table tbody tr")[n - 1];
  return row && [...row.querySelectorAll("td")].map((cell) => cell.textContent);
}
export const rowCount = () => document.querySelectorAll(".agi-table tbody tr").length;
/** The summary's value beside `label`, or undefined. */
export function summaryOf(label: string) {
  const items = [...document.querySelectorAll(".agi-summary > div")];
  return items.find((item) => item.querySelector("dt")?.textContent === label)?.querySelector("dd")
    ?.textContent;
}
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".agi-results")?.textContent ?? "";

/** PV → 6,000,000.00: the valid change; the impairment turns `none`. */
export const higherValueInUse = () => type(field("valueInUse"), "6000000.00");
/** k → 6: `out_of_range`. */
export const tooManyAssets = () => type(field("count"), "6");
export const mendCount = () => type(field("count"), "3");
/** CA_2 cleared: `required`. */
export const clearCarrying = () => type(carrying(2), "");
export const mendCarrying = () => type(carrying(2), "1500000.00");

/** Types a whole input into the form, as a student would: k first, then each asset. */
export function fill(input: AssetGroupImpairmentSampleInputs) {
  type(field("goodwill"), input.goodwill);
  type(field("groupNetFairValue"), input.groupNetFairValue ?? "");
  type(field("valueInUse"), input.valueInUse);
  type(field("count"), `${input.assets.length}`);
  for (const [at, asset] of input.assets.entries()) {
    type(carrying(at + 1), asset.carrying);
    type(netFairValue(at + 1), asset.netFairValue ?? "");
  }
}
