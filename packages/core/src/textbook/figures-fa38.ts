// FAMA-75 (D1309): FA-38's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { LessorLeaseScenario } from "./lessor-lease-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-38: the figures the ✦ demo answer quotes, claims first, then the finance-lease details. */
export function fa38Figures({ expected }: LessorLeaseScenario): TextbookFigure[] {
  return [
    { key: "receiptsPresentValue", value: expected.receiptsPresentValue },
    { key: "fairValue", value: expected.fairValue },
    { key: "grossInvestment", value: expected.grossInvestment ?? "" },
    { key: "netInvestment", value: expected.netInvestment ?? "" },
    { key: "unearnedFinanceIncome", value: expected.unearnedFinanceIncome ?? "" },
  ];
}
