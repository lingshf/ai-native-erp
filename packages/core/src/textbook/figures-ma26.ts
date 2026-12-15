// FAMA-61 (D1233): MA-26's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { OptimalCashBalanceScenario } from "./optimal-cash-balance-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-26: C*, both total costs and Δ, the numbers the ✦ demo answer quotes. */
export function ma26Figures({ expected }: OptimalCashBalanceScenario): TextbookFigure[] {
  return [
    { key: "optimum", value: expected.optimal.balance },
    { key: "optimalTotal", value: expected.optimal.totalCost },
    { key: "currentTotal", value: expected.current.totalCost },
    { key: "delta", value: expected.delta },
  ];
}
