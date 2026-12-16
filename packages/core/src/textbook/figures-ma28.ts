// FAMA-68 (D1265): MA-28's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { DividendPolicyScenario } from "./dividend-policy-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-28: both policies' dividends, the numbers the ✦ demo answer quotes. */
export function ma28Figures({ expected }: DividendPolicyScenario): TextbookFigure[] {
  return [
    { key: "residualDividend", value: expected.residualDividend },
    { key: "fixedDividend", value: expected.fixedDividend },
  ];
}
