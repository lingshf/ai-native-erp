// FAMA-26 (D1007): MA-13's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { InvestmentCenterScenario } from "./investment-center-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-13: ROI and residual income now, the ROI after accepting, and the project's RI. */
export function ma13Figures({ expected }: InvestmentCenterScenario): TextbookFigure[] {
  const { current, project, after } = expected;
  return [
    { key: "roi", value: current.roi },
    { key: "residualIncome", value: current.residualIncome },
    { key: "afterRoi", value: after?.roi ?? "" },
    { key: "projectResidualIncome", value: project?.residualIncome ?? "" },
  ];
}
