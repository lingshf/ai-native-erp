// FAMA-65 (D1258): MA-27's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { FinancialLeverageScenario } from "./financial-leverage-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-27: EBIT* and both plans' EPS, the numbers the ✦ demo answer quotes. */
export function ma27Figures({ expected }: FinancialLeverageScenario): TextbookFigure[] {
  return [
    { key: "indifferenceEbit", value: expected.indifferenceEbit },
    { key: "equityEps", value: expected.equityPlan.eps },
    { key: "debtEps", value: expected.debtPlan.eps },
  ];
}
