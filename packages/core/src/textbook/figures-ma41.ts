// FAMA-89 (D1337): MA-41's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ManagerialStatementAnalysisScenario } from "./managerial-statement-analysis-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-41: the figures the ✦ demo answer quotes. */
export function ma41Figures({ expected }: ManagerialStatementAnalysisScenario): TextbookFigure[] {
  return [
    { key: "currentReturnOnEquity", value: expected.current.returnOnEquity },
    { key: "leverageEffect", value: expected.effects.leverage },
    { key: "currentSpread", value: expected.current.spread },
    { key: "operatingEffect", value: expected.effects.operating },
  ];
}
