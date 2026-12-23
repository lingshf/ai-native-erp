// FAMA-92 (D1347): FA-45's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { CustomerLoyaltyPointsScenario } from "./customer-loyalty-points-types.ts";
import type { TextbookFigure } from "./types.ts";

/**
 * FA-45: the figures the ✦ demo answer quotes, in its order: the points' stand-alone price, the
 * stand-alone total, the amounts allocated to the goods and the points, the cumulative and
 * current points revenue and the contract liability.
 */
export function fa45Figures({ expected }: CustomerLoyaltyPointsScenario): TextbookFigure[] {
  return [
    { key: "pointsStandalonePrice", value: expected.pointsStandalonePrice },
    { key: "standaloneTotal", value: expected.standaloneTotal },
    { key: "goodsAllocated", value: expected.goodsAllocated },
    { key: "pointsAllocated", value: expected.pointsAllocated },
    { key: "cumulativeRevenue", value: expected.cumulativeRevenue },
    { key: "currentRevenue", value: expected.currentRevenue },
    { key: "contractLiability", value: expected.contractLiability },
  ];
}
