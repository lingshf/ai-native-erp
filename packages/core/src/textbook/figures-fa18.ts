// FAMA-36 (D1070): FA-18's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ExpectedCreditLossScenario } from "./expected-credit-loss-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-18: the total interest income, the total impairment and the closing loss allowance. */
export function fa18Figures({ expected }: ExpectedCreditLossScenario): TextbookFigure[] {
  return [
    { key: "totalInterestIncome", value: expected.totalInterestIncome },
    { key: "totalImpairment", value: expected.totalImpairment },
    { key: "closingLossAllowance", value: expected.closingLossAllowance },
  ];
}
