import type { AiInterpretContext, CustomerLoyaltyPointsInput } from "@erp/core/application";
import { fa45Contrasts, fa45CustomerLoyaltyPoints } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { customerLoyaltyPointsContext } from "./demo-answer-cases-customer-loyalty-points.ts";

// FAMA-92 (D1347): the demo answer for a customerLoyaltyPoints input, shared by
// demo-ai-customer-loyalty-points{,-bounds}.test.ts.
export type Language = "zh" | "en";
export const answer = (language: Language, input: CustomerLoyaltyPointsInput, teaching = true) =>
  demoInterpretAnswer({
    ...customerLoyaltyPointsContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
export const everyAnswer = (input: CustomerLoyaltyPointsInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** The sample, then every fixed contrast, with its expected claims. */
export const answered = [
  ["sample", fa45CustomerLoyaltyPoints] as const,
  ...Object.entries(fa45Contrasts),
].map(
  ([name, { inputs, expected }]) =>
    [name, inputs, [expected.claims.allocation, expected.claims.redemption]] as [
      string,
      CustomerLoyaltyPointsInput,
      readonly [string, string],
    ],
);
