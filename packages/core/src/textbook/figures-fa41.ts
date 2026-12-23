// FAMA-84 (D1326): FA-41's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { DefinedBenefitPlanScenario } from "./defined-benefit-plan-types.ts";
import type { TextbookFigure } from "./types.ts";

/**
 * FA-41: the figures the ✦ demo answer quotes, each without a sign as the answer has none:
 * what profit or loss bears, net interest, the actuarial loss and the closing net liability.
 */
export function fa41Figures({ expected }: DefinedBenefitPlanScenario): TextbookFigure[] {
  return [
    { key: "profitOrLoss", value: expected.profitOrLoss },
    { key: "netInterest", value: expected.netInterest },
    { key: "actuarialLoss", value: expected.actuarialLoss },
    { key: "closingNetLiability", value: expected.closingNetLiability },
  ];
}
