// FAMA-85 (D1327): MA-39's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ConvertibleBondScenario } from "./convertible-bond-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-39: the figures the ✦ demo answer quotes, in the answer's order. */
export function ma39Figures({ expected }: ConvertibleBondScenario): TextbookFigure[] {
  return [
    { key: "coupon", value: expected.coupon },
    { key: "floorValueAtCall", value: expected.floorValueAtCall },
    { key: "preTaxCost", value: expected.preTaxCost },
    { key: "preTaxEquityCost", value: expected.preTaxEquityCost },
  ];
}
