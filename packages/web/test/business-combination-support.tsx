// FAMA-79 (D1315): helpers for the business-combination page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields, the two measurement tables and the entry, FA-36's field-naming reasons
// (D1280 ②), a whole-input fill, the no-result check shared by the page and field tests and the
// task's changes (task "异步事件表": common control, case a; back and C 7000000, case b;
// p 80.001, `invalid`; V cleared, `required`; V 10%, n3).
import type { BusinessCombinationField } from "@erp/core/contracts/business-combination";
import type { BusinessCombinationSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/business-combination/business-combination-inputs.tsx";
import type { businessCombinationEn } from "../src/business-combination/business-combination-labels-en.ts";
import { businessCombinationZh as zh } from "../src/business-combination/business-combination-labels.ts";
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

export type Text = typeof zh | typeof businessCombinationEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-39`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/business-combination${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["bcm.title"], level: 2 });
  return fetcher;
}

/** The control of field `name`: the type's select or a number's text input. */
export const input = (name: BusinessCombinationField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: BusinessCombinationField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["bcm.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["bcm.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".bcm-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: BusinessCombinationField, t: Text = zh) =>
  t["bcm.fixField"].replace("{field}", t[`bcm.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: BusinessCombinationField, t: Text = zh) =>
  t["bcm.missingField"].replace("{field}", t[`bcm.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".bcm-results .bcm-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

type TableKey = "bcm.costTable" | "bcm.initialTable" | "bcm.entryTable";
/** A result table's body as rows of cell texts; empty when it is not shown. */
export const table = (key: TableKey, t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t[key]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** 合并成本与商誉 as [item, amount] rows; empty under common control. */
export const cost = (t: Text = zh) => table("bcm.costTable", t);
/** 初始投资成本与差额 as [item, amount] rows; empty when not under common control. */
export const initial = (t: Text = zh) => table("bcm.initialTable", t);
/** 合并日分录 as [Dr/Cr, account, amount] rows. */
export const entries = (t: Text = zh) => table("bcm.entryTable", t);

/** FA-39's cost rows in Chinese. */
export const sampleCost = [
  [zh["bcm.row.cost"], "9,000,000.00"],
  [zh["bcm.row.fairShare"], "8,000,000.00"],
  [zh["bcm.row.goodwill"], "1,000,000.00"],
  [zh["bcm.row.bargainGain"], "0.00"],
  [zh["bcm.row.nonControllingInterest"], "2,000,000.00"],
];
/** FA-39's entry in Chinese: the cost debited to the investment and credited to cash. */
export const sampleEntries = [
  [zh["bcm.side.debit"], zh["bcm.account.investment"], "9,000,000.00"],
  [zh["bcm.side.credit"], zh["bcm.account.cash"], "9,000,000.00"],
];
/** Case a's initial-cost rows in Chinese. */
export const commonInitial = [
  [zh["bcm.row.bookShare"], "6,400,000.00"],
  [zh["bcm.row.paid"], "9,000,000.00"],
  [zh["bcm.row.difference"], "2,600,000.00"],
  [zh["bcm.row.premiumReduced"], "500,000.00"],
  [zh["bcm.row.retainedReduced"], "2,100,000.00"],
  [zh["bcm.row.premiumAdded"], "0.00"],
];

/** The claim sentences under the tables, in order. */
export const claims = () =>
  [...document.querySelectorAll(".bcm-claim")].map((claim) => claim.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".bcm-results")?.textContent ?? "";

/** Case a: under common control. */
export const chooseCommon = () => type(input("controlType"), "common");
/** Case b: back to not under common control and C 7000000, the cost below the fair share. */
export function bargain() {
  type(input("controlType"), "nonCommon");
  type(input("consideration"), "7000000");
}
/** p 80.001: three decimal places, `invalid`. */
export const fractionalShare = () => type(input("sharePercent"), "80.001");
export const mendShare = () => type(input("sharePercent"), "80");
/** V cleared (n4): `required`. */
export const clearFair = () => type(input("fairNetAssets"), "");
/** V 10% (n3): `invalid`. */
export const percentFair = () => type(input("fairNetAssets"), "10%");
export const mendFair = () => type(input("fairNetAssets"), "10000000.00");

/** Types a whole input into the form, as a student would; the type is chosen in its select. */
export function fill(inputs: BusinessCombinationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as BusinessCombinationField), value);
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(cost()).toEqual([]);
  expect(initial()).toEqual([]);
  expect(entries()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
