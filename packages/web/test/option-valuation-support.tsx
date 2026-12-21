// FAMA-78 (D1312): helpers for the option-valuation page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the three result tables, FA-36's field-naming reasons (D1280 ②), a whole-input fill, the
// no-result check shared by the page and field tests and the task's changes (task "异步事件表":
// K 40, case a; r 0 after it, case b; r 3.001, `invalid`; r 25, the whole-set rule, case x; K
// cleared, `required`).
import type { OptionValuationField } from "@erp/core/contracts/option-valuation";
import type { OptionValuationContrast, OptionValuationSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fieldId } from "../src/option-valuation/option-valuation-inputs.tsx";
import type { optionValuationEn } from "../src/option-valuation/option-valuation-labels-en.ts";
import { optionValuationZh as zh } from "../src/option-valuation/option-valuation-labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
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

export type Text = typeof zh | typeof optionValuationEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-35`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/option-valuation${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["ov.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: OptionValuationField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: OptionValuationField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ov.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["ov.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ov-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: OptionValuationField, t: Text = zh) =>
  t["ov.fixField"].replace("{field}", t[`ov.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: OptionValuationField, t: Text = zh) =>
  t["ov.missingField"].replace("{field}", t[`ov.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".ov-results .ov-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** One result table as [item, value] rows; empty without a result. */
const tableRows = (name: string) =>
  [...document.querySelectorAll(`table[aria-label="${name}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The three result tables as [item, value] rows, one after the other. */
export const valuation = (t: Text = zh) => [
  ...tableRows(t["ov.payoffs"]),
  ...tableRows(t["ov.replication"]),
  ...tableRows(t["ov.riskNeutral"]),
];
const rowKeys = [
  "ov.row.upPrice",
  "ov.row.downPrice",
  "ov.row.upPayoff",
  "ov.row.downPayoff",
  "ov.row.hedgeRatio",
  "ov.row.borrowing",
  "ov.row.callValue",
  "ov.row.upProbability",
  "ov.row.putValue",
  "ov.row.intrinsicValue",
  "ov.row.timeValue",
] as const;
/** The eleven rows with these values, in the three tables' order. */
export const rowsOf = (t: Text, values: readonly string[]) =>
  rowKeys.slice(0, values.length).map((key, at) => [t[key], values[at]]);
/** MA-35's eleven values: Su, Sd, Cu, Cd, H, B, C, p, P, IV, TV. */
export const sampleValues = [
  "75.00",
  "48.00",
  "13.00",
  "0.00",
  "0.4815",
  "22.44",
  "6.45",
  "0.5111",
  "6.65",
  "0.00",
  "6.45",
];
/** MA-35's rows in Chinese. */
export const sampleValuation = rowsOf(zh, sampleValues);
/** The value of row `at` (0 Su, 1 Sd, 2 Cu, 3 Cd, 4 H, 5 B, 6 C, 7 p, 8 P, 9 IV, 10 TV). */
export const valueAt = (at: number) => valuation()[at]?.[1];
/** The claim sentences under the tables, in order: moneyness, time value, detail. */
export const claims = () =>
  [...document.querySelectorAll(".ov-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".ov-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".ov-results")?.textContent ?? "";

/** K 40 (case a): in the money either way; C 21.17. */
export const strikeInTheMoney = () => type(input("strikePrice"), "40");
/** r 0 (case b, after case a): the call has no time value. */
export const noInterest = () => type(input("riskFreeRate"), "0");
/** r 3.001: three decimal places, `invalid`. */
export const fractionalRate = () => type(input("riskFreeRate"), "3.001");
/** r 25 (case x): not below the up move, so the whole-set rule breaks. */
export const rateAtUpMove = () => type(input("riskFreeRate"), "25");
export const mendRate = () => type(input("riskFreeRate"), "3");
/** K cleared: `required`. */
export const clearStrike = () => type(input("strikePrice"), "");
export const mendStrike = () => type(input("strikePrice"), "62.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: OptionValuationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as OptionValuationField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: OptionValuationContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-35 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-35");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Focus on the open panel's collapse button. */
export const focusInPanel = () =>
  within(panel() as HTMLElement)
    .getByRole("button", { name: interpretLabels.zh.collapse })
    .focus();

/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
export function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(valuation()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
