// FAMA-32 (D1047): helpers shared by the lease-liability page tests. Keyboard moves come from the
// bank reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import { act, fireEvent, screen, within } from "@testing-library/react";
import type { LeaseLiabilityField } from "@erp/core/contracts/lease-liability";
import type { LeaseLiabilityContrast, LeaseLiabilitySampleInputs } from "@erp/core/textbook";
import type { Language } from "../src/ui/labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { tab } from "./bank-reconciliation-support.ts";
import type { leaseLiabilityEn } from "../src/lease/lease-liability-labels-en.ts";
import type { leaseLiabilityZh } from "../src/lease/lease-liability-labels.ts";

export type Text = typeof leaseLiabilityZh | typeof leaseLiabilityEn;
type TypedField = Exclude<LeaseLiabilityField, "timing">;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/lease-liability${query}`);

export const field = (t: Text, key: TypedField) =>
  screen.getByLabelText(t[`leaseLiability.field.${key}`]) as HTMLInputElement;
export const radio = (t: Text, timing: "end" | "start") =>
  screen.getByLabelText(t[`leaseLiability.timing.${timing}`]) as HTMLInputElement;
/** Tabs until the target has focus; fails rather than reaching it any other way. */
export function tabToElement(target: HTMLElement, name: string) {
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${name}`);
}
export const tabToField = (t: Text, key: TypedField) => tabToElement(field(t, key), key);
/** Tabs to a timing radio and chooses it with Space, as a browser does. */
export function chooseByKeyboard(t: Text, timing: "end" | "start") {
  const target = tabToElement(radio(t, timing), timing);
  fireEvent.keyDown(target, { key: " " });
  fireEvent.keyUp(target, { key: " " });
  act(() => target.click());
}
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["leaseLiability.explain"]}` }) as HTMLButtonElement;
export const table = (t: Text, key: "scheduleTable" | "journalTable") =>
  screen.queryByRole("table", { name: t[`leaseLiability.${key}`] });
export const journalTable = (t: Text) =>
  screen.findByRole("table", { name: t["leaseLiability.journalTable"] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** Every term and value on the page's summaries, in order: the measurement, then total interest. */
export const summaries = () =>
  [...document.querySelectorAll(".lease-liability-summary dt")].map((term) => [
    term.textContent,
    term.nextElementSibling?.textContent,
  ]);

/** Fills the four typed fields by change events and clicks the timing. */
export function fill(t: Text, inputs: LeaseLiabilitySampleInputs) {
  const { timing, ...typed } = inputs;
  for (const [key, value] of Object.entries(typed))
    fireEvent.change(field(t, key as TypedField), { target: { value } });
  fireEvent.click(radio(t, timing));
}

/** The page as it should read, from the scope's hand-calculated JSON. */
export function expectedPage(
  t: Text,
  language: Language,
  { inputs, expected }: LeaseLiabilityContrast,
) {
  const n = (value: string) => decimalText(value, language);
  return {
    schedule: expected.schedule.map((row) => [
      String(row.period),
      n(row.opening),
      n(row.interest),
      n(row.payment),
      n(row.closing),
    ]),
    journal: expected.entries.flatMap(({ step, lines }) =>
      lines.map(({ side, account, amount }) => [
        t[`leaseLiability.step.${step}`],
        t[`leaseLiability.account.${account}`],
        side === "debit" ? n(amount) : "",
        side === "credit" ? n(amount) : "",
      ]),
    ),
    summaries: [
      [t["leaseLiability.measure.leaseLiability"], n(expected.leaseLiability)],
      [t["leaseLiability.measure.paidAtCommencement"], n(expected.paidAtCommencement)],
      [t["leaseLiability.measure.initialDirectCosts"], n(inputs.initialDirectCosts)],
      [t["leaseLiability.measure.rightOfUseAsset"], n(expected.rightOfUseAsset)],
      [t["leaseLiability.totalInterest"], n(expected.totalInterest)],
    ],
  };
}
