// FAMA-92 (D1347): FA-45's result tables, claim sentences and the answer's method sentence as the
// GUI tests expect them, each amount written by `money()` (D1228) and each whole count of points
// grouped without cents, as the page shows them. Shared by customer-loyalty-points-gui (the page)
// and the teaching-sample E2E and FA walk through it.
import {
  type CustomerLoyaltyPointsField,
  customerLoyaltyPointsClaimFigures,
  customerLoyaltyPointsClaimText,
  customerLoyaltyPointsFieldText,
  customerLoyaltyPointsMethodText,
} from "@erp/core/contracts/customer-loyalty-points";
import type { CustomerLoyaltyPointsContrast } from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { money } from "./textbook-walkthrough.ts";

/** A table's label key, in the order the page shows them. */
export type TableKey = "clp.allocation" | "clp.revenue";
export const TABLES = ["clp.allocation", "clp.revenue"] as const satisfies readonly TableKey[];

/** A figure as the page groups it: an amount to the cent, a whole count of points without cents. */
export const shown = (value: string) =>
  value.includes(".") ? money(value) : money(value).slice(0, -".00".length);

/** The figures the sentences quote, as the page shows them. */
const claimFigures = ({ inputs, expected }: CustomerLoyaltyPointsContrast) =>
  customerLoyaltyPointsClaimFigures(expected, inputs, shown);

/** The two claim sentences: the allocation, then the redemption. */
export const claimSentences = (language: Language, contrast: CustomerLoyaltyPointsContrast) => [
  ...customerLoyaltyPointsClaimText(language, contrast.expected.claims, claimFigures(contrast)),
];

/** The answer's method sentence: the points' stand-alone price. */
export const methodSentence = (language: Language, contrast: CustomerLoyaltyPointsContrast) =>
  customerLoyaltyPointsMethodText(language, claimFigures(contrast));

/**
 * Each table's figure cells, top to bottom, left to right: the allocation's stand-alone price,
 * ratio and allocated price for the goods, the points and the total; then the revenue table's six.
 */
export function tableCells({ inputs, expected: e }: CustomerLoyaltyPointsContrast): string[][] {
  const typed = (name: CustomerLoyaltyPointsField) =>
    customerLoyaltyPointsFieldText(name, inputs[name]);
  const allocation = [
    [typed("goodsStandalonePrice"), e.ratios.goods, e.goodsAllocated],
    [e.pointsStandalonePrice, e.ratios.points, e.pointsAllocated],
    [e.standaloneTotal, "100.00", typed("contractPrice")],
  ];
  const revenue = [
    e.cumulativeRevenue,
    typed("priorPointsRevenue"),
    e.currentRevenue,
    e.pointsAllocated,
    e.cumulativeRevenue,
    e.contractLiability,
  ];
  return [allocation.flat().map(shown), revenue.map(shown)];
}
