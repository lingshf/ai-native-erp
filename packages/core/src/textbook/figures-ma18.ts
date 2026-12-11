// FAMA-44 (D1130): MA-18's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { JointProductsScenario } from "./joint-products-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-18: product J1's amount by each method and its processing increment. */
export function ma18Figures({ expected }: JointProductsScenario): TextbookFigure[] {
  return [
    { key: "physicalJ1", value: expected.physical[0] ?? "" },
    { key: "salesValueJ1", value: expected.salesValue[0] ?? "" },
    { key: "netRealisableJ1", value: expected.netRealisable[0] ?? "" },
    { key: "incrementJ1", value: expected.decisions[0]?.increment ?? "" },
  ];
}
