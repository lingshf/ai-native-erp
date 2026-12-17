// FAMA-27 (D1017): helpers shared by the transfer-pricing page tests. Keyboard moves come from the
// bank reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type {
  TransferPricingField,
  TransferPricingInputs,
} from "@erp/core/contracts/transfer-pricing";
import type { transferPricingEn } from "../src/management/transfer-pricing-labels-en.ts";
import type { transferPricingZh } from "../src/management/transfer-pricing-labels.ts";

export type Text = typeof transferPricingZh | typeof transferPricingEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/transfer-pricing${query}`);
export const field = (t: Text, key: TransferPricingField) =>
  screen.getByLabelText(t[`transfer.field.${key}`]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["transfer.explain"]}` }) as HTMLButtonElement;
/** The ✦ found by its accessible description too; throws unless that is the given reason. */
export const explainDescribedBy = (t: Text, reason: string) =>
  screen.getByRole("button", { name: `✦ ${t["transfer.explain"]}`, description: reason });
export const figures = (t: Text) => screen.findByRole("table", { name: t["transfer.table"] });
export const noResult = (t: Text) => screen.queryByRole("table", { name: t["transfer.table"] });

/** Each row of a table, the header included, as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .map((row) => [...row.children].map((child) => child.textContent));

/** The method's row by its heading. */
export const row = async (t: Text, method: string) =>
  rows(await figures(t)).find((cells) => cells[0] === method) ?? [];

/** The range block's lines, then its no-range line if any. */
export const rangeLines = () =>
  [...document.querySelectorAll(".transfer-range li, .transfer-none")].map(
    (line) => line.textContent,
  );

/** The conflict notes below the table. */
export const conflicts = () =>
  [...document.querySelectorAll(".transfer-conflict")].map((line) => line.textContent);

/** Fills the form by change events, as a test of the page, not of the keyboard. */
export function fill(t: Text, inputs: Partial<TransferPricingInputs>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as TransferPricingField), { target: { value } });
}
