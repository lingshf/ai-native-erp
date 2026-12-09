// FAMA-38 (D1086): helpers shared by the depreciation methods page tests. Keyboard moves come from
// the bank reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import type { FixedAssetDepreciationField } from "@erp/core/contracts/fixed-asset-depreciation";
import type { DepreciationSampleInputs, DepreciationSampleMethod } from "@erp/core/textbook";
import { act, fireEvent, screen, within } from "@testing-library/react";
import type { fixedAssetDepreciationEn } from "../src/fixed-assets/fixed-asset-depreciation-labels-en.ts";
import type { fixedAssetDepreciationZh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { tab } from "./bank-reconciliation-support.ts";

export type Text = typeof fixedAssetDepreciationZh | typeof fixedAssetDepreciationEn;
type AmountField = Exclude<FixedAssetDepreciationField, "method">;
type TableKey = "comparisonTable" | "detailTable" | "entryTable";

export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/fixed-asset-depreciation${query}`);

export const field = (t: Text, key: AmountField) =>
  screen.getByLabelText(t[`depreciation.field.${key}`]) as HTMLInputElement;
export const radio = (t: Text, method: DepreciationSampleMethod) =>
  screen.getByRole("radio", { name: t[`depreciation.method.${method}`] }) as HTMLInputElement;

/** Tabs until `target` has focus; fails rather than reaching it any other way. */
export function tabToElement(target: HTMLElement, name: string) {
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${name}`);
}
export const tabToField = (t: Text, key: AmountField) => tabToElement(field(t, key), key);

/** Space on the focused radio checks it, as a browser does. */
export function space() {
  const focused = document.activeElement as HTMLElement;
  fireEvent.keyDown(focused, { key: " " });
  fireEvent.keyUp(focused, { key: " " });
  if (focused instanceof HTMLInputElement && focused.type === "radio") act(() => focused.click());
}

export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["depreciation.explain"]}` }) as HTMLButtonElement;

/** A result table by its caption; the detail table's caption names the method. */
export function table(t: Text, key: TableKey, method?: DepreciationSampleMethod) {
  const name = t[`depreciation.${key}`].replace(
    "{method}",
    method ? t[`depreciation.method.${method}`] : "",
  );
  return screen.queryByRole("table", { name });
}
export const comparisonTable = (t: Text) =>
  screen.findByRole("table", { name: t["depreciation.comparisonTable"] });

/** Each row below the header as its cells' text, the footer included. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The value shown beside a summary term. */
export const summary = (term: string) =>
  [...document.querySelectorAll(".depreciation-summary dt")].find((dt) => dt.textContent === term)
    ?.nextElementSibling?.textContent;

/** Sets the amounts by change events and checks the method, in the order given. */
export function fill(t: Text, inputs: Partial<DepreciationSampleInputs>) {
  for (const [key, value] of Object.entries(inputs)) {
    if (key === "method") fireEvent.click(radio(t, value as DepreciationSampleMethod));
    else fireEvent.change(field(t, key as AmountField), { target: { value } });
  }
}
