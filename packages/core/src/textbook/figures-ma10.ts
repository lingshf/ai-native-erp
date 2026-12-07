// FAMA-21 (D959): MA-10's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { MakeOrBuyScenario } from "./ma10-make-or-buy.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-10: both options' relevant costs, the rent, the difference and the two unit prices. */
export function ma10Figures({ expected }: MakeOrBuyScenario): TextbookFigure[] {
  return [
    { key: "makeRelevantCost", value: expected.make.relevantCost },
    { key: "purchaseCost", value: expected.buy.purchaseCost },
    { key: "opportunityCost", value: expected.make.opportunityCost },
    { key: "difference", value: expected.difference },
    { key: "maximumPurchasePrice", value: expected.maximumPurchasePrice },
    { key: "fullUnitCost", value: expected.fullCost.unitCost },
  ];
}
