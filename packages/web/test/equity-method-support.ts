// FAMA-30 (D1042): helpers shared by the equity-method page tests. Keyboard moves come from the
// bank reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { EquityMethodField } from "@erp/core/contracts/equity-method";
import type { EquityMethodContrast, EquityMethodSampleInputs } from "@erp/core/textbook";
import type { Language } from "../src/ui/labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { tab } from "./bank-reconciliation-support.ts";
import type { equityMethodEn } from "../src/long-term-investment/equity-method-labels-en.ts";
import type { equityMethodZh } from "../src/long-term-investment/equity-method-labels.ts";

export type Text = typeof equityMethodZh | typeof equityMethodEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/equity-method${query}`);

export const fillIn = (text: string, params: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_match, name: string) => params[name] ?? "");
export const field = (t: Text, key: EquityMethodField) =>
  screen.getByLabelText(t[`equityMethod.field.${key}`]) as HTMLInputElement;
/** Tabs until the field labelled key has focus; fails rather than reaching it any other way. */
export function tabToField(t: Text, key: EquityMethodField) {
  const target = field(t, key);
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${key}`);
}
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["equityMethod.explain"]}` }) as HTMLButtonElement;
export const rollTable = (t: Text) =>
  screen.findByRole("table", { name: t["equityMethod.rollTable"] });
export const table = (t: Text, key: "rollTable" | "componentsTable" | "journalTable") =>
  screen.queryByRole("table", { name: t[`equityMethod.${key}`] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** Every term and value on the page's summaries, in order: initial, profit impact, cost method. */
export const summaries = () =>
  [...document.querySelectorAll(".equity-method-summary dt")].map((term) => [
    term.textContent,
    term.nextElementSibling?.textContent,
  ]);

/** Fills the six fields by change events. */
export function fill(t: Text, inputs: EquityMethodSampleInputs) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as EquityMethodField), { target: { value } });
}

const effectIcon = { bargain: "▲", implicit: "◆", none: "＝" } as const;

/**
 * The page as it should read, from the scope's hand-calculated JSON; `afterOci` is the roll's
 * carrying amount after the OCI share, written out by hand.
 */
export function expectedPage(
  t: Text,
  language: Language,
  { inputs, expected }: EquityMethodContrast,
  afterOci: string,
) {
  const n = (value: string) => decimalText(value, language);
  const effect = expected.goodwillEffect;
  const difference = effect === "bargain" ? expected.bargainGain : expected.implicitGoodwill;
  const excess =
    expected.unrecognizedLoss === "0.00"
      ? ""
      : `⚑ ${fillIn(t["equityMethod.memorandum"], { amount: n(expected.unrecognizedLoss) })}`;
  const ending = [t["equityMethod.roll.ending"], "", n(expected.endingCarrying)];
  return {
    roll: [
      [t["equityMethod.roll.initial"], "", n(expected.initialCarrying)],
      [t["equityMethod.roll.oci"], n(expected.ociShare), afterOci],
      [
        t["equityMethod.roll.dividends"],
        `−${n(expected.dividendShare)}`,
        n(expected.carryingBeforeIncome),
      ],
      [
        t["equityMethod.roll.netIncome"],
        n(expected.recognizedIncome) + excess,
        n(expected.endingCarrying),
      ],
      ending,
    ],
    components: [
      ...(["cost", "incomeAdjustment", "oci"] as const).map((key) => [
        t[`equityMethod.component.${key}`],
        n(expected.components[key]),
      ]),
      [t["equityMethod.roll.ending"], n(expected.endingCarrying)],
    ],
    journal: expected.entries.map(({ step, debit, credit, amount }) => [
      t[`equityMethod.step.${step}`],
      t[`equityMethod.account.${debit}`],
      t[`equityMethod.account.${credit}`],
      n(amount),
    ]),
    summaries: [
      [t["equityMethod.share"], n(expected.shareOfFairValue)],
      [
        fillIn(t["equityMethod.compare"], {
          cost: n(inputs.cost),
          share: n(expected.shareOfFairValue),
        }),
        `${effectIcon[effect]} ${fillIn(t[`equityMethod.effect.${effect}`], { amount: n(difference) })}`,
      ],
      [t["equityMethod.initialCarrying"], n(expected.initialCarrying)],
      [t["equityMethod.profitImpact"], n(expected.profitImpact)],
      [t["equityMethod.costMethodCarrying"], n(expected.costMethod.carrying)],
      [t["equityMethod.costMethodIncome"], n(expected.costMethod.investmentIncome)],
    ],
  };
}
