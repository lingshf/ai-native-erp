// FAMA-62 (D1240): FA-31's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { NonmonetaryExchangeScenario } from "./nonmonetary-exchange-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-31: the cost, the gain and the comparison's cost the ✦ demo answer quotes. */
export function fa31Figures({ expected }: NonmonetaryExchangeScenario): TextbookFigure[] {
  const figures: TextbookFigure[] = [
    { key: "cost", value: expected.cost },
    { key: "gain", value: expected.gain },
  ];
  if (expected.alternative)
    figures.push({ key: "alternativeCost", value: expected.alternative.cost });
  return figures;
}
