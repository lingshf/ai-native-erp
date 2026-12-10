// FAMA-41 (D1103): FA-21's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { RevenueRecognitionScenario } from "./revenue-recognition-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-21: the transaction price, the revenue recognised and the gap to what was received. */
export function fa21Figures({ expected }: RevenueRecognitionScenario): TextbookFigure[] {
  return [
    { key: "transactionPrice", value: expected.transactionPrice },
    { key: "recognisedTotal", value: expected.recognisedTotal },
    { key: "gap", value: expected.gap },
  ];
}
