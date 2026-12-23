import {
  aiInterpretLimits,
  type VariableConsiderationInput,
  variableConsiderationClaimValues,
} from "@erp/core/application";
import { expect, it } from "vitest";
import { variableConsiderationResult } from "./support/demo-answer-cases-variable-consideration.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { answer, answered } from "./support/variable-consideration-demo.ts";

// FAMA-90 (D1340) AC 4 and 6, D990: all six claim combinations (constraint × methodGap) have a
// fixed witness and a search start, and every fixed answer is within the task book's structural
// bounds (zh 379, zh + principles 533, en 650, en + principles 1169 — 31 under the answer limit).
// The claims always come from a recalculation, so the bounds are checked on the fixed answers.
const { constraint, methodGap } = variableConsiderationClaimValues;
const six = constraint.flatMap((c) => methodGap.map((g) => `${c}/${g}`)).sort();
const combinationOf = (input: VariableConsiderationInput) => {
  const { claims } = variableConsiderationResult(input);
  return `${claims.constraint}/${claims.methodGap}`;
};

it("the six claim combinations each have a fixed witness", () => {
  expect([...new Set(answered.map(([, input]) => combinationOf(input)))].sort()).toEqual(six);
});

it("D990: the search's starts cover all six claim combinations", () => {
  const entry = searchEntries.find(({ scope }) => scope === "variableConsideration");
  if (!entry?.claim) throw new Error("variableConsideration is not registered with its claims");
  const seen = startsOf(entry).map(({ inputs }) =>
    combinationOf(inputs as VariableConsiderationInput),
  );
  expect([...new Set(seen)].sort()).toEqual(six);
});

it("D990: every fixed answer is within the task book's structural bounds", () => {
  const bounds = { "zh+principles": 533, zh: 379, "en+principles": 1169, en: 650 };
  for (const [, input] of answered)
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}` as keyof typeof bounds;
        expect(answer(language, input, teaching).length).toBeLessThanOrEqual(bounds[key]);
      }
  expect(aiInterpretLimits.answer - bounds["en+principles"]).toBe(31);
});
