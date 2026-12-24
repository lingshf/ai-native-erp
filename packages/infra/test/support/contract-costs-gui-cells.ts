// FAMA-96 (D1361): FA-47's result tables, claim sentences and the answer's method and total
// sentences as the GUI tests expect them, each amount written by `money()` (D1228) and each whole
// count of months without cents, as the page shows them. Shared by contract-costs-gui (the page)
// and the teaching-sample E2E and FA walk through it.
import {
  contractCostsClaimFigures,
  contractCostsClaimText,
  contractCostsMethodText,
  contractCostsTotalText,
} from "@erp/core/contracts/contract-costs";
import type { ContractCostsContrast } from "@erp/core/textbook";
import type { ContractCostsKey } from "../../../web/src/contract-costs/contract-costs-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { money } from "./textbook-walkthrough.ts";

/** A table's label key, in the order the page shows them. */
export type TableKey = "ccs.costs" | "ccs.test";
export const TABLES = ["ccs.costs", "ccs.test"] as const satisfies readonly TableKey[];

/** Each table's row names, top to bottom, word for word as the task book's sample tables. */
export const ROWS: Readonly<Record<TableKey, readonly ContractCostsKey[]>> = {
  "ccs.costs": [
    "ccs.row.incurred",
    "ccs.row.expensed",
    "ccs.row.asset",
    "ccs.row.monthly",
    "ccs.row.amortised",
    "ccs.row.carrying",
  ],
  "ccs.test": [
    "ccs.row.carryingTotal",
    "ccs.row.considerationLeft",
    "ccs.row.costsToCome",
    "ccs.row.difference",
    "ccs.row.impairmentLoss",
    "ccs.row.carryingAfter",
  ],
};

/** A figure as the page groups it: an amount to the cent, a whole count of months without cents. */
const shown = (value: string) =>
  value.includes(".") ? money(value) : money(value).slice(0, -".00".length);

/** The figures the sentences quote, as the page shows them. */
const claimFigures = ({ inputs, expected }: ContractCostsContrast) =>
  contractCostsClaimFigures(expected, inputs, shown);

/** The two claim sentences: the expedient, then the impairment test. */
export const claimSentences = (language: Language, contrast: ContractCostsContrast) => [
  ...contractCostsClaimText(language, contrast.expected.claims, claimFigures(contrast)),
];

/** The answer's method sentence: what is expensed, capitalised and amortised so far. */
export const methodSentence = (language: Language, contrast: ContractCostsContrast) =>
  contractCostsMethodText(language, claimFigures(contrast));

/** The answer's last sentence: both assets' carrying amount after impairment. */
export const totalSentence = (language: Language, contrast: ContractCostsContrast) =>
  contractCostsTotalText(language, claimFigures(contrast));

/**
 * Each table's figure cells, top to bottom, left to right: table 1's six rows of costs to obtain
 * and to fulfil, then table 2's six amounts of the impairment test.
 */
export function tableCells({ expected: e }: ContractCostsContrast): string[][] {
  const costs = [
    [e.costsIncurredToObtain, e.costsIncurredToFulfil],
    [e.expensedToObtain, e.expensedToFulfil],
    [e.assetToObtain, e.assetToFulfil],
    [e.monthlyToObtain, e.monthlyToFulfil],
    [e.amortisedToObtain, e.amortisedToFulfil],
    [e.carryingToObtain, e.carryingToFulfil],
  ];
  const test = [
    e.carryingTotal,
    e.considerationLeft,
    e.costsToComeShown,
    e.difference,
    e.impairmentLoss,
    e.carryingAfter,
  ];
  return [costs.flat().map(shown), test.map(shown)];
}
