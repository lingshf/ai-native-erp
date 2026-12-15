// FAMA-60 (D1232): MA-25's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { CreditPolicyScenario } from "./credit-policy-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-25: Δ and each plan's pre-tax profit, the numbers the ✦ demo answer quotes. */
export function ma25Figures({ expected }: CreditPolicyScenario): TextbookFigure[] {
  return [
    { key: "delta", value: expected.delta.result },
    { key: "current", value: expected.current.result },
    { key: "proposed", value: expected.proposed.result },
  ];
}
