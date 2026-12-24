import {
  aiInterpretLimits,
  type CustomerLoyaltyPointsInput,
  customerLoyaltyPointsClaimValues,
} from "@erp/core/application";
import { expect, it } from "vitest";
import { answer, answered } from "./support/customer-loyalty-points-demo.ts";
import { customerLoyaltyPointsResult } from "./support/demo-answer-cases-customer-loyalty-points.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-92 (D1347) AC 4 and 6, D990: all nine claim combinations (allocation × redemption) have a
// fixed witness and a search start, and every fixed answer is within the task book's structural
// bounds (zh 413, zh + principles 546, en 717, en + principles 1167 — 33 under the answer limit).
// The claims always come from a recalculation, so the bounds are checked on the fixed answers.
const { allocation, redemption } = customerLoyaltyPointsClaimValues;
const nine = allocation.flatMap((a) => redemption.map((r) => `${a}/${r}`)).sort();
const combinationOf = (input: CustomerLoyaltyPointsInput) => {
  const { claims } = customerLoyaltyPointsResult(input);
  return `${claims.allocation}/${claims.redemption}`;
};

it("the nine claim combinations each have a fixed witness", () => {
  expect([...new Set(answered.map(([, input]) => combinationOf(input)))].sort()).toEqual(nine);
});

it("D990: the search's starts cover all nine claim combinations", () => {
  const entry = searchEntries.find(({ scope }) => scope === "customerLoyaltyPoints");
  if (!entry?.claim) throw new Error("customerLoyaltyPoints is not registered with its claims");
  const seen = startsOf(entry).map(({ inputs }) =>
    combinationOf(inputs as CustomerLoyaltyPointsInput),
  );
  expect([...new Set(seen)].sort()).toEqual(nine);
});

it("D990: every fixed answer is within the task book's structural bounds", () => {
  const bounds = { "zh+principles": 546, zh: 413, "en+principles": 1167, en: 717 };
  for (const [, input] of answered)
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}` as keyof typeof bounds;
        expect(answer(language, input, teaching).length).toBeLessThanOrEqual(bounds[key]);
      }
  expect(aiInterpretLimits.answer - bounds["en+principles"]).toBe(33);
});
