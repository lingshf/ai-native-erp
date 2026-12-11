// FAMA-43 (D1129): FA-22's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { IntangibleAssetScenario } from "./intangible-asset-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-22: year 1's expense, the amount capitalised, year 1's amortisation and the impairment. */
export function fa22Figures({ expected }: IntangibleAssetScenario): TextbookFigure[] {
  return [
    { key: "firstYearExpense", value: expected.firstYearExpense },
    { key: "capitalised", value: expected.capitalised },
    { key: "firstYearAmortisation", value: expected.years[0]?.amortisation ?? "" },
    { key: "impairmentLoss", value: expected.impairment?.loss ?? "" },
  ];
}
