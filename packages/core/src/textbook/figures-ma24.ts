// FAMA-57 (D1213): MA-24's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { EconomicValueAddedScenario } from "./economic-value-added-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-24: EVA, NOPAT and the capital charge, the numbers the ✦ demo answer quotes. */
export function ma24Figures({ expected }: EconomicValueAddedScenario): TextbookFigure[] {
  return [
    { key: "eva", value: expected.eva },
    { key: "nopat", value: expected.nopat },
    { key: "charge", value: expected.charge },
  ];
}
