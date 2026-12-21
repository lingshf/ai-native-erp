// FAMA-77 (D1311): MA-34's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { LeaseOrBuyScenario } from "./lease-or-buy-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-34: the figures the ✦ demo answer quotes, the decision first, then the residual and factors. */
export function ma34Figures({ expected }: LeaseOrBuyScenario): TextbookFigure[] {
  return [
    { key: "netAdvantageOfLeasing", value: expected.netAdvantageOfLeasing },
    { key: "pvAfterTaxRent", value: expected.pvAfterTaxRent },
    { key: "netCostOfBuying", value: expected.netCostOfBuying },
    { key: "afterTaxResidual", value: expected.afterTaxResidual },
    { key: "annuityFactor", value: expected.annuityFactor },
    { key: "pvTaxShields", value: expected.pvTaxShields },
    { key: "pvResidual", value: expected.pvResidual },
  ];
}
