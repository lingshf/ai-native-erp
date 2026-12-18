// FAMA-69 (D1271): helpers for the accounting-policy-change page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields, the effect table, a whole-input fill and the task's changes (task "异步事件表":
// A0 −900,000 and A1 100,000, case a; practicability 不能, case c; A0 700000.001, `invalid`; A0
// cleared, `required`).
import type { AccountingPolicyChangeField } from "@erp/core/contracts/accounting-policy-change";
import type { AccountingPolicyChangeSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/accounting-policy-change/accounting-policy-change-inputs.tsx";
import type { accountingPolicyChangeEn } from "../src/accounting-policy-change/accounting-policy-change-labels-en.ts";
import { accountingPolicyChangeZh as zh } from "../src/accounting-policy-change/accounting-policy-change-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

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

export type Text = typeof zh | typeof accountingPolicyChangeEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-36`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/accounting-policy-change${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["apc.title"], level: 2 });
  return fetcher;
}

/** The field 
ame`: the practicability is a select, the others are text inputs. */
export const input = (name: AccountingPolicyChangeField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement | HTMLSelectElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: AccountingPolicyChangeField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["apc.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["apc.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".apc-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: AccountingPolicyChangeField, t: Text = zh) =>
  t["apc.fixField"].replace("{field}", t[`apc.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: AccountingPolicyChangeField, t: Text = zh) =>
  t["apc.missingField"].replace("{field}", t[`apc.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".apc-results .apc-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 会计政策变更的影响 as [item, amount] rows; empty without a result. */
export const effect = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["apc.effect"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The amount column, T0 to N2 ("不计算" for a prospective row). */
export const amounts = (t: Text = zh) => effect(t).map(([, figure]) => figure);
/** Rows 1–5 under prospective application: "不计算" each. */
export const notComputed = (t: Text = zh) => Array.from({ length: 5 }, () => t["apc.notComputed"]);
/** The amount of row `at` (0 T0, 1 N0, 2 T1, 3 N1, 4 C, 5 R, 6 U, 7 T2, 8 N2). */
export const amount = (at: number) => amounts()[at];
/** The claim sentences under the table, in order. */
export const claims = () =>
  [...document.querySelectorAll(".apc-claim")].map((claim) => claim.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".apc-results")?.textContent ?? "";

/** A0 −900,000 and A1 100,000 (case a): the valid change; the cumulative effect turns negative. */
export function lowerCumulative() {
  type(input("earlierDifference"), "-900000");
  type(input("priorDifference"), "100000");
}
/** Practicability 不能 (case c): the valid change; the policy is applied prospectively. */
export const markImpracticable = () => type(input("practicable"), "no");
/** A0 700000.001: three places, `invalid`. */
export const threePlaceEarlier = () => type(input("earlierDifference"), "700000.001");
/** A0 cleared: `required`. */
export const clearEarlier = () => type(input("earlierDifference"), "");
export const mendEarlier = () => type(input("earlierDifference"), "700000.00");

/** Types a whole input into the form, as a student would; the practicability is chosen. */
export function fill(inputs: AccountingPolicyChangeSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as AccountingPolicyChangeField), value);
}

/** The effect table's row labels, T0 to N2. */
const rowKeys = [
  "apc.row.earlierTaxEffect",
  "apc.row.priorOpeningAdjustment",
  "apc.row.priorTaxEffect",
  "apc.row.priorNetProfitAdjustment",
  "apc.row.cumulativeEffect",
  "apc.row.surplusReserveAdjustment",
  "apc.row.retainedEarningsAdjustment",
  "apc.row.currentTaxEffect",
  "apc.row.currentNetProfitEffect",
] as const;
/** [label, figure] rows for the first `figures.length` rows. */
export const rowsOf = (t: Text, figures: readonly string[]) =>
  rowKeys.slice(0, figures.length).map((key, at) => [t[key], figures[at]]);
/** The amounts drawn with emphasis (the negative ones). */
export const emphasised = () =>
  [...document.querySelectorAll(".apc-table td.apc-emphasis")].map((cell) => cell.textContent);
/** The Tab stops of the inputs card. */
export const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(
    ".apc-inputs input, .apc-inputs select, .apc-inputs button",
  ),
];
