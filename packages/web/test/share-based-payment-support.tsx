// FAMA-58 (D1217): helpers for the share-based payment page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields by path, the year table, a whole-input fill and the task's valid and invalid changes
// (task "异步事件表": case a's leavers — L₂ 70 and P₂ 90 need L₃ 95 and M 55 to stay legal —
// reversal now `some`; M 127, `exercised_over_vested`; n 6, `out_of_range`; FV cleared,
// `required`).
import type { ShareBasedPaymentIssuePath } from "@erp/core/contracts/share-based-payment";
import type { ShareBasedPaymentSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/share-based-payment/share-based-payment-inputs.tsx";
import type { shareBasedPaymentEn } from "../src/share-based-payment/share-based-payment-labels-en.ts";
import { shareBasedPaymentZh as zh } from "../src/share-based-payment/share-based-payment-labels.ts";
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
  panel,
  panelAlert,
  type Reply,
  send,
  sentBodies,
  settle,
  signals,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

export type Text = typeof zh | typeof shareBasedPaymentEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-29`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/share-based-payment${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["sbp.title"], level: 2 });
  return fetcher;
}

/** `fairValue`, `left.1`: a field's place as the textbook's issue strings write it. */
export const pathOf = (key: string) => {
  const [name, at] = key.split(".");
  return (at === undefined ? [name] : [name, Number(at)]) as ShareBasedPaymentIssuePath;
};
export const field = (key: string) =>
  document.getElementById(fieldId(pathOf(key))) as HTMLInputElement | null;
/** The field at `key`, which the test expects to be shown. */
export const input = (key: string) => {
  const found = field(key);
  expect(found, key).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (key: string) =>
  document.getElementById(input(key).getAttribute("aria-describedby") ?? "")?.textContent;
/** "须在 {min} 到 {max} 之间。" as the page words it in Chinese. */
export const rangeIssue = (min: string, max: string) =>
  zh["sbp.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["sbp.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".sbp-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["sbp.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

const cells = (selector: string) =>
  [...document.querySelectorAll(`${selector} tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The year table: [year, vesting, cumulative, expense] for each row, the total last. */
export const years = () => cells(".sbp-table:not(.sbp-entries)");
/** The entry preview: [entry, side, account, amount] for each line. */
export const entries = () => cells(".sbp-entries");
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".sbp-results")?.textContent ?? "";
/** The year rows' field keys shown, in Tab order. */
export const yearKeys = () =>
  [...document.querySelectorAll(".sbp-year input")].map((element) =>
    element.id.replace(/^sbp-/u, "").replace("-", "."),
  );

/**
 * Case a's leavers (L₂ 70, P₂ 90, L₃ 95, M 55): the valid change; year 2 now reverses. Typed so
 * that every step is legal (M first, L₂ last): a passing field issue would close an open panel
 * (D1273 ②).
 */
export function moreLeave() {
  type(input("exercisedPersons"), "55");
  type(input("expected.1"), "90");
  type(input("left.2"), "95");
  type(input("left.1"), "70");
}
/** M 127: `exercised_over_vested`. */
export const overExercise = () => type(input("exercisedPersons"), "127");
export const mendExercise = () => type(input("exercisedPersons"), "126");
/** n 6: `out_of_range`, the year rows disappear. */
export const tooManyYears = () => type(input("vestingYears"), "6");
/** FV cleared: `required`. */
export const clearFairValue = () => type(input("fairValue"), "");
export const mendFairValue = () => type(input("fairValue"), "12.00");

/** Types a whole input into the form, as a student would, in Tab order. */
export function fill(inputs: ShareBasedPaymentSampleInputs) {
  for (const name of ["fairValue", "optionsPerPerson", "grantees", "vestingYears"] as const)
    type(input(name), inputs[name]);
  inputs.left.forEach((value, at) => {
    type(input(`left.${at}`), value);
    const expected = inputs.expected[at];
    if (expected !== undefined) type(input(`expected.${at}`), expected);
  });
  for (const name of ["exercisePrice", "parValue", "exercisedPersons"] as const)
    type(input(name), inputs[name]);
}
