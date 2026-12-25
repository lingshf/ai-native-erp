// FAMA-98 (D1364): FA-48's two result tables, claim sentences and the answer's method and close
// sentences as the GUI tests expect them, each amount written by `money()` (D1228) and the whole
// count of years without cents, as the page shows them. Shared by significant-financing-gui (the
// page) and the teaching-sample E2E and FA walk through it.
import {
  significantFinancingClaimFigures,
  significantFinancingClaimSource,
  significantFinancingClaimText,
  significantFinancingCloseText,
  significantFinancingMethodText,
} from "@erp/core/contracts/significant-financing";
import type { SignificantFinancingContrast } from "@erp/core/textbook";
import type { SignificantFinancingKey } from "../../../web/src/significant-financing/significant-financing-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { sfcInput } from "./demo-answer-cases-significant-financing.ts";
import { money } from "./textbook-walkthrough.ts";

/** A table's label key, in the order the page shows them. */
export type TableKey = "sfc.price" | "sfc.schedule";

/** Table 1's row names, top to bottom, word for word as the task book's sample table. */
export const PRICE_ROWS = [
  "sfc.row.consideration",
  "sfc.row.transactionPrice",
  "sfc.row.financingComponent",
] as const satisfies readonly SignificantFinancingKey[];

/** The tables a case shows: table 2 only without the expedient, when it has years to list. */
export const tablesOf = ({ expected }: SignificantFinancingContrast): TableKey[] =>
  expected.schedule.length > 0 ? ["sfc.price", "sfc.schedule"] : ["sfc.price"];

/** Table 2's column headers: amortised cost when deferred, a contract liability in advance. */
export const scheduleColumns = ({
  inputs,
}: SignificantFinancingContrast): SignificantFinancingKey[] => [
  "sfc.col.year",
  ...["opening", "interest", "closing"].map(
    (column) => `sfc.col.${inputs.timing}.${column}` as SignificantFinancingKey,
  ),
];

/** A figure as the page groups it: an amount to the cent, a whole count of years without cents. */
const shown = (value: string) => {
  if (value === "") return value;
  return value.includes(".") ? money(value) : money(value).slice(0, -".00".length);
};

/** The figures the sentences quote, as the page shows them. */
const claimFigures = ({ inputs, expected }: SignificantFinancingContrast) =>
  significantFinancingClaimFigures(
    significantFinancingClaimSource(expected),
    sfcInput(inputs),
    shown,
  );

/** The two claim sentences: the expedient, then the price against the consideration. */
export const claimSentences = (language: Language, contrast: SignificantFinancingContrast) => [
  ...significantFinancingClaimText(language, contrast.expected.claims, claimFigures(contrast)),
];

/** The answer's method sentence, only without the expedient: table 2's first and last years. */
export const methodSentence = (language: Language, contrast: SignificantFinancingContrast) =>
  significantFinancingMethodText(language, claimFigures(contrast));

/** The answer's last sentence: revenue at the price, and the financing component. */
export const closeSentence = (language: Language, contrast: SignificantFinancingContrast) =>
  significantFinancingCloseText(language, claimFigures(contrast));

/** The answer's own sentences after the facts: the method (without the expedient), the claims. */
export const answerSentences = (language: Language, contrast: SignificantFinancingContrast) => [
  ...(contrast.expected.claims.expedient === "notApplied"
    ? [methodSentence(language, contrast)]
    : []),
  ...claimSentences(language, contrast),
  closeSentence(language, contrast),
];

/**
 * Each shown table's figure cells, top to bottom, left to right: table 1's three amounts, then
 * table 2's opening, interest and closing year by year and the total row's interest alone.
 */
export function tableCells({ expected: e }: SignificantFinancingContrast): string[][] {
  const price = [e.consideration, e.transactionPrice, e.financingComponent].map(shown);
  if (e.schedule.length === 0) return [price];
  const years = e.schedule.flatMap((year) => [year.opening, year.interest, year.closing]);
  return [price, [...years, "", e.financingComponent, ""].map(shown)];
}
