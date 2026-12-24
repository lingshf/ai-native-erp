// FAMA-94 (D1352): FA-46's result tables, claim sentences and the answer's method and total
// sentences as the GUI tests expect them, each amount written by `money()` (D1228) and each whole
// count of units grouped without cents, as the page shows them. Shared by
// sales-with-right-of-return-gui (the page) and the teaching-sample E2E and FA walk through it.
import {
  salesWithRightOfReturnClaimFigures,
  salesWithRightOfReturnClaimText,
  salesWithRightOfReturnMethodText,
  salesWithRightOfReturnTotalText,
} from "@erp/core/contracts/sales-with-right-of-return";
import type { SalesWithRightOfReturnContrast } from "@erp/core/textbook";
import type { SalesWithRightOfReturnKey } from "../../../web/src/sales-with-right-of-return/sales-with-right-of-return-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { money } from "./textbook-walkthrough.ts";

/** A table's label key, in the order the page shows them. */
export type TableKey = "swr.refund" | "swr.revenue";
export const TABLES = ["swr.refund", "swr.revenue"] as const satisfies readonly TableKey[];

/** Each table's row names, top to bottom, word for word as the task book's sample tables. */
export const ROWS: Readonly<Record<TableKey, readonly SalesWithRightOfReturnKey[]>> = {
  "swr.refund": [
    "swr.row.atSale",
    "swr.row.change",
    "swr.row.balance",
    "swr.row.returned",
    "swr.row.left",
  ],
  "swr.revenue": ["swr.row.atSale", "swr.row.change", "swr.row.settlement", "swr.row.total"],
};

/** A figure as the page groups it: an amount to the cent, a whole count of units without cents. */
export const shown = (value: string) =>
  value.includes(".") ? money(value) : money(value).slice(0, -".00".length);

/** The figures the sentences quote, as the page shows them. */
const claimFigures = ({ inputs, expected }: SalesWithRightOfReturnContrast) =>
  salesWithRightOfReturnClaimFigures(expected, inputs, shown);

/** The two claim sentences: the re-estimate, then the settlement. */
export const claimSentences = (language: Language, contrast: SalesWithRightOfReturnContrast) => [
  ...salesWithRightOfReturnClaimText(language, contrast.expected.claims, claimFigures(contrast)),
];

/** The answer's method sentence: the four figures at sale. */
export const methodSentence = (language: Language, contrast: SalesWithRightOfReturnContrast) =>
  salesWithRightOfReturnMethodText(language, claimFigures(contrast));

/** The answer's last sentence: the revenue and cost recognised in total. */
export const totalSentence = (language: Language, contrast: SalesWithRightOfReturnContrast) =>
  salesWithRightOfReturnTotalText(language, claimFigures(contrast));

/**
 * Each table's figure cells, top to bottom, left to right: table 1's five rows of refund
 * liability and return asset, then table 2's four rows of revenue and cost, whose adjustment when
 * returns end is table 1's last row.
 */
export function tableCells({ expected: e }: SalesWithRightOfReturnContrast): string[][] {
  const refund = [
    [e.refundLiabilityAtSale, e.returnAssetAtSale],
    [e.refundLiabilityChange, e.returnAssetChange],
    [e.refundLiability, e.returnAsset],
    [e.refundsPaid, e.returnedGoodsCost],
    [e.refundLiabilityLeft, e.returnAssetLeft],
  ];
  const revenue = [
    [e.revenueAtSale, e.costAtSale],
    [e.revenueChange, e.costChange],
    [e.refundLiabilityLeft, e.returnAssetLeft],
    [e.cumulativeRevenue, e.cumulativeCost],
  ];
  return [refund.flat().map(shown), revenue.flat().map(shown)];
}
