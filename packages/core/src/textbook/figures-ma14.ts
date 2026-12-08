// FAMA-27 (D1017): MA-14's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { TransferPricingScenario } from "./transfer-pricing-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-14: the lowest and highest price, the company's gain, and the full-cost-plus price. */
export function ma14Figures({ expected }: TransferPricingScenario): TextbookFigure[] {
  const { range, costPlus } = expected;
  return [
    { key: "minimumPrice", value: range.minimumPrice },
    { key: "maximumPrice", value: range.maximumPrice },
    { key: "companyGain", value: range.companyGain },
    { key: "costPlusPrice", value: costPlus.price },
  ];
}
