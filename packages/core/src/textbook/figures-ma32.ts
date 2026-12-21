// FAMA-73 (D1299): MA-32's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { EnterpriseValuationScenario } from "./enterprise-valuation-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-32: the figures the ✦ demo answer quotes, claims first, then the details. */
export function ma32Figures({ expected }: EnterpriseValuationScenario): TextbookFigure[] {
  return [
    { key: "terminalPresentValue", value: expected.terminalPresentValue },
    { key: "forecastPresentValue", value: expected.forecastPresentValue },
    { key: "entityValue", value: expected.entityValue },
    { key: "equityValue", value: expected.equityValue },
    { key: "presentValue1", value: expected.presentValue1 },
    { key: "presentValue2", value: expected.presentValue2 },
    { key: "presentValue3", value: expected.presentValue3 },
    { key: "terminalValue", value: expected.terminalValue },
  ];
}
