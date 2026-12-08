// FAMA-37 (D1077): FA-19's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { BondPayableScenario } from "./bond-payable-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-19: the liability and equity components and the capital reserve on conversion. */
export function fa19Figures({ expected }: BondPayableScenario): TextbookFigure[] {
  return [
    { key: "liabilityComponent", value: expected.liabilityComponent },
    { key: "equityComponent", value: expected.equityComponent },
    { key: "capitalReserve", value: expected.capitalReserve },
  ];
}
