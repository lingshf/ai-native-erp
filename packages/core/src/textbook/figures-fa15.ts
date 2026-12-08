// FAMA-33 (D1055): FA-15's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { DebtInvestmentScenario } from "./debt-investment-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-15: the initial amount, the effective rate and the total interest income. */
export function fa15Figures({ expected }: DebtInvestmentScenario): TextbookFigure[] {
  return [
    { key: "initialAmount", value: expected.initialAmount },
    { key: "effectiveRatePercent", value: expected.effectiveRatePercent },
    { key: "totalInterestIncome", value: expected.totalInterestIncome },
  ];
}
