// FAMA-63 (D1251): helpers for the foreign-currency statement translation page tests. The app, the
// stubbed ✦ endpoint and the panel's controls are FAMA-42's, imported from its support file; this
// adds the page, its fields, the translated balance sheet, a whole-input fill and the task's valid
// and invalid changes (task "异步事件表": the closing rate 6.9, case a; 7.10000, `invalid`; A
// cleared, `required`).
import type { FxStatementTranslationField } from "@erp/core/contracts/fx-statement-translation";
import type { FxStatementTranslationSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/fx-statement-translation/fx-statement-translation-inputs.tsx";
import type { fxStatementTranslationEn } from "../src/fx-statement-translation/fx-statement-translation-labels-en.ts";
import { fxStatementTranslationZh as zh } from "../src/fx-statement-translation/fx-statement-translation-labels.ts";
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

export type Text = typeof zh | typeof fxStatementTranslationEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-32`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/fx-statement-translation${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["fst.title"], level: 2 });
  return fetcher;
}

/** The field `name`. */
export const input = (name: FxStatementTranslationField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: FxStatementTranslationField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["fst.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".fst-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: FxStatementTranslationField, t: Text = zh) =>
  t["fst.fixField"].replace("{field}", t[`fst.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: FxStatementTranslationField, t: Text = zh) =>
  t["fst.missingField"].replace("{field}", t[`fst.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".fst-results .fst-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 折算后的资产负债表 as [item, foreign currency, rate, RMB] rows; empty without a result. */
export const statement = (t: Text = zh) =>
  [...(document.querySelectorAll(`table[aria-label="${t["fst.statement"]}"] tbody tr`) ?? [])].map(
    (row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The RMB column of row `at` (0 assets … 4 other comprehensive income … 6 total). */
export const rmb = (at: number) => statement()[at]?.[3];
/** Everything the results section shows. */
export const shown = () => document.querySelector(".fst-results")?.textContent ?? "";

/** The closing rate 6.9 (case a): the valid change; the claim becomes loss. */
export const lowerClosingRate = () => type(input("closingRate"), "6.9");
/** The closing rate 7.10000: five places, `invalid`. */
export const fivePlaceRate = () => type(input("closingRate"), "7.10000");
export const mendRate = () => type(input("closingRate"), "7.1000");
/** A cleared: `required`. */
export const clearAssets = () => type(input("totalAssets"), "");
export const mendAssets = () => type(input("totalAssets"), "2000000.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: FxStatementTranslationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as FxStatementTranslationField), value);
}
