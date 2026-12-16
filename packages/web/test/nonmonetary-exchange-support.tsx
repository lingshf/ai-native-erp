// FAMA-62 (D1240): helpers for the non-monetary asset exchange page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields and radios, the two tables, a whole-input fill and the task's valid and invalid
// changes (task "异步事件表": basis `no`, case c; the boot 250,000, r=, `boot_ratio_at_least_25`;
// C cleared, `required`).
import type { NonmonetaryExchangeField } from "@erp/core/contracts/nonmonetary-exchange";
import type { NonmonetaryExchangeSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/nonmonetary-exchange/nonmonetary-exchange-inputs.tsx";
import type { nonmonetaryExchangeEn } from "../src/nonmonetary-exchange/nonmonetary-exchange-labels-en.ts";
import { nonmonetaryExchangeZh as zh } from "../src/nonmonetary-exchange/nonmonetary-exchange-labels.ts";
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

export type Text = typeof zh | typeof nonmonetaryExchangeEn;
type AppComponent = typeof App;
type Basis = NonmonetaryExchangeSampleInputs["fairValueBasis"];
type Direction = NonmonetaryExchangeSampleInputs["bootDirection"];

/** Renders the app on the page; `query` such as `?sample=FA-31`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/nonmonetary-exchange${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["ne.title"], level: 2 });
  return fetcher;
}

export const field = (name: NonmonetaryExchangeField) =>
  document.getElementById(fieldId(name)) as HTMLInputElement | null;
/** The field `name`, which the test expects to be shown. */
export const input = (name: NonmonetaryExchangeField) => {
  const found = field(name);
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: NonmonetaryExchangeField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

/** The basis radio, by its words. */
export const basisRadio = (basis: Basis, t: Text = zh) =>
  screen.getByRole("radio", { name: t[`ne.basis.${basis}`] }) as HTMLInputElement;
/** The boot direction radio, by its words. */
export const directionRadio = (direction: Direction, t: Text = zh) =>
  screen.getByRole("radio", { name: t[`ne.direction.${direction}`] }) as HTMLInputElement;
/** Chooses a radio from its focused group, as the arrow keys do in a browser. */
export function choose(radio: HTMLInputElement) {
  radio.focus();
  fireEvent.click(radio);
}

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ne.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ne-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["ne.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

const rows = (table: Element | null, part: string) =>
  [...(table?.querySelectorAll(`${part} tr`) ?? [])].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const tableNamed = (name: string) => document.querySelector(`table[aria-label="${name}"]`);
/** 换入资产成本与损益 as [item, fair value, carrying amount] rows; empty without a result. */
export const measures = (t: Text = zh) => rows(tableNamed(t["ne.measure"]), "tbody");
/** The two column heads, each with its 本例 or 对照 mark. */
export const columnHeads = (t: Text = zh) =>
  rows(tableNamed(t["ne.measure"]), "thead")[0]?.slice(1) ?? [];
/** The entry preview as [Dr/Cr, account, amount] lines, then its total row. */
export const entries = (t: Text = zh) => rows(tableNamed(t["ne.entries"]), "tbody");
export const entryTotal = (t: Text = zh) => rows(tableNamed(t["ne.entries"]), "tfoot")[0];
/** Everything the results section shows. */
export const shown = () => document.querySelector(".ne-results")?.textContent ?? "";
export const ruleNotes = () =>
  [...document.querySelectorAll(".ne-rules li")].map((note) => note.textContent);

/** Basis `no` (case c): the valid change; the claims become carryingAmount and none. */
export const carryingBasis = () => choose(basisRadio("no"));
/** The boot 250,000 (r=): `boot_ratio_at_least_25`. */
export const quarterBoot = () => type(input("boot"), "250000.00");
export const mendBoot = () => type(input("boot"), "50000.00");
/** C cleared: `required`. */
export const clearCarrying = () => type(input("carryingAmount"), "");
export const mendCarrying = () => type(input("carryingAmount"), "600000.00");

/** Types a whole input into the form, as a student would: both radios, then the fields. */
export function fill({
  fairValueBasis,
  bootDirection,
  ...fields
}: NonmonetaryExchangeSampleInputs) {
  choose(basisRadio(fairValueBasis));
  choose(directionRadio(bootDirection));
  for (const [name, value] of Object.entries(fields))
    type(input(name as NonmonetaryExchangeField), value);
}
