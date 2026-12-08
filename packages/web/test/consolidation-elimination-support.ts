// FAMA-31 (D1046): helpers shared by the consolidation worksheet page tests. Keyboard moves come
// from the bank reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import { fireEvent, screen, within } from "@testing-library/react";
import {
  type ConsolidationEliminationField,
  hundredths,
  money,
} from "@erp/core/contracts/consolidation-elimination";
import type { ConsolidationContrast, ConsolidationSampleInputs } from "@erp/core/textbook";
import type { Language } from "../src/ui/labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { tab } from "./bank-reconciliation-support.ts";
import type { consolidationEn } from "../src/consolidation/consolidation-labels-en.ts";
import type { consolidationZh } from "../src/consolidation/consolidation-labels.ts";

export type Text = typeof consolidationZh | typeof consolidationEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/consolidation-elimination${query}`);

export const field = (t: Text, key: ConsolidationEliminationField) =>
  screen.getByLabelText(t[`consolidation.field.${key}`]) as HTMLInputElement;
/** Tabs until the field labelled key has focus; fails rather than reaching it any other way. */
export function tabToField(t: Text, key: ConsolidationEliminationField) {
  const target = field(t, key);
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${key}`);
}
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["consolidation.explain"]}` }) as HTMLButtonElement;
export const journalTable = (t: Text) =>
  screen.findByRole("table", { name: t["consolidation.journalTable"] });
export const table = (t: Text, key: "methodsTable" | "journalTable") =>
  screen.queryByRole("table", { name: t[`consolidation.${key}`] });

/** Each row below the column headings as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** Every term and value on the page's summaries, in order: initial, equity, consolidated income. */
export const summaries = () =>
  [...document.querySelectorAll(".consolidation-summary dt")].map((term) => [
    term.textContent,
    term.nextElementSibling?.textContent,
  ]);

/** Fills the nine fields by change events. */
export function fill(t: Text, inputs: ConsolidationSampleInputs) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as ConsolidationEliminationField), { target: { value } });
}

/** The page as it should read, from the scope's hand-calculated JSON. */
export function expectedPage(
  t: Text,
  language: Language,
  { inputs, expected }: ConsolidationContrast,
) {
  const n = (value: string) => decimalText(value, language);
  return {
    methods: [
      [t["consolidation.method.income"], n(expected.costMethodIncome), n(expected.incomeShare)],
      [t["consolidation.method.investment"], n(inputs.cost), n(expected.adjustedInvestment)],
    ],
    journal: expected.entries.flatMap(({ step, lines }) => {
      const total = n(
        money(
          lines
            .filter(({ side }) => side === "debit")
            .reduce((sum, { amount }) => sum + hundredths(amount), 0n),
        ),
      );
      return [
        [`${t[`consolidation.step.${step}`]}${t[`consolidation.why.${step}`]}`],
        ...lines.map(({ side, account, amount }) => [
          `${t[`consolidation.side.${side}`]} ${t[`consolidation.account.${account}`]}`,
          side === "debit" ? n(amount) : "",
          side === "credit" ? n(amount) : "",
        ]),
        [t["consolidation.total"], total, total],
      ];
    }),
    summaries: (
      [
        ["consolidation.share", expected.shareOfNetAssets],
        ["consolidation.goodwill", expected.goodwill],
        ["consolidation.nciAtAcquisition", expected.nciAtAcquisition],
        ["consolidation.subsidiaryEndingEquity", expected.subsidiaryEndingEquity],
        ["consolidation.nciEnding", expected.nciEnding],
        ["consolidation.nciIncome", expected.nciIncome],
        ["consolidation.unrealizedProfit", expected.unrealizedProfit],
        ["consolidation.consolidatedNetIncome", expected.consolidatedNetIncome],
        ["consolidation.attributableToParent", expected.attributableToParent],
        ["consolidation.attributableToNci", expected.nciIncome],
      ] as const
    ).map(([key, value]) => [t[key], n(value)]),
  };
}
