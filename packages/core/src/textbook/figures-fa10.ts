// FAMA-25 (D994): FA-10's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ProfitAppropriationScenario } from "./fa10-profit-appropriation.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-10: the base, the two reserves, what the investors may receive and the ending balance. */
export function fa10Figures({ expected }: ProfitAppropriationScenario): TextbookFigure[] {
  return [
    { key: "lossRecovered", value: expected.lossRecovered },
    { key: "appropriationBase", value: expected.appropriationBase },
    { key: "statutoryReserve", value: expected.statutoryReserve },
    { key: "discretionaryReserve", value: expected.discretionaryReserve },
    { key: "availableToInvestors", value: expected.availableToInvestors },
    { key: "endingRetained", value: expected.endingRetained },
  ];
}
