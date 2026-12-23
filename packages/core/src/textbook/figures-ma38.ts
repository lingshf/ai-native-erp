// FAMA-83 (D1322): MA-38's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { PortfolioRiskScenario } from "./portfolio-risk-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-38: the figures the ✦ demo answer quotes, in the answer's order. */
export function ma38Figures({ expected }: PortfolioRiskScenario): TextbookFigure[] {
  return [
    { key: "portfolioReturn", value: expected.portfolioReturn },
    { key: "portfolioStdDev", value: expected.portfolioStdDev },
    { key: "weightedStdDev", value: expected.weightedStdDev },
  ];
}
