// FAMA-91 (D1341): MA-42's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { TextbookFigure } from "./types.ts";
import type { WorkingCapitalFinancingScenario } from "./working-capital-financing-types.ts";

/** MA-42: the figures the ✦ demo answer quotes. */
export function ma42Figures({ expected }: WorkingCapitalFinancingScenario): TextbookFigure[] {
  return [
    { key: "longTermSources", value: expected.longTermSources },
    { key: "troughRatio", value: expected.trough.ratio },
    { key: "peakRatio", value: expected.peak.ratio },
    { key: "troughIdleFunds", value: expected.trough.idleFunds },
    { key: "peakTemporaryDebt", value: expected.peak.temporaryDebt },
  ];
}
