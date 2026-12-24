// FAMA-94 (D1352): FA-46's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { SalesWithRightOfReturnScenario } from "./sales-with-right-of-return-types.ts";
import type { TextbookFigure } from "./types.ts";

/** The answer quotes a signed adjustment by its size, the sentence giving the direction. */
const size = (value: string) => value.replace(/^-/u, "");

/**
 * FA-46: the figures the ✦ demo answer quotes, in its order: the refund liability and revenue at
 * sale, the balance sheet date adjustment, what is left when returns end and the cumulative revenue.
 */
export function fa46Figures({ expected }: SalesWithRightOfReturnScenario): TextbookFigure[] {
  return [
    { key: "refundLiabilityAtSale", value: expected.refundLiabilityAtSale },
    { key: "revenueAtSale", value: expected.revenueAtSale },
    { key: "refundLiabilityChange", value: size(expected.refundLiabilityChange) },
    { key: "refundLiabilityLeft", value: size(expected.refundLiabilityLeft) },
    { key: "cumulativeRevenue", value: expected.cumulativeRevenue },
  ];
}
