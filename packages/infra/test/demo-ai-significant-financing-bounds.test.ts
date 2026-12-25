import {
  aiInterpretLimits,
  type SignificantFinancingClaimFigures,
  type SignificantFinancingClaims,
  type SignificantFinancingInput,
  significantFinancingClaimSentences,
  significantFinancingClaimValues,
  significantFinancingFactsText,
} from "@erp/core/application";
import {
  type SignificantFinancingTiming,
  significantFinancingTimings,
} from "@erp/core/contracts/significant-financing";
import { expect, it } from "vitest";
import { significantFinancingResult } from "./support/demo-answer-cases-significant-financing.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { answer, answered, opening, principles } from "./support/significant-financing-demo.ts";

// FAMA-98 (D1364) D990: the six reachable claim combinations (timing × expedient × price) each
// have a fixed witness and a search start; the task book's structural bounds (zh 391,
// zh + principles 547, en 759, en + principles 1,164 — 36 under the answer limit) are the longest
// answer with every placeholder at its widest, and every fixed answer is within them.
const six = [
  "advance/applied/equal",
  "advance/notApplied/above",
  "advance/notApplied/equal",
  "deferred/applied/equal",
  "deferred/notApplied/below",
  "deferred/notApplied/equal",
];
const combinationOf = (input: SignificantFinancingInput) => {
  const { claims } = significantFinancingResult(input);
  return `${input.timing}/${claims.expedient}/${claims.price}`;
};
const bounds = { "zh+principles": 547, zh: 391, "en+principles": 1164, en: 759 };
const boundOf = (language: "zh" | "en", teaching: boolean) =>
  bounds[`${language}${teaching ? "+principles" : ""}` as keyof typeof bounds];

/** Every placeholder at its widest: results 14, the consideration 12, years 2, the rate 5. */
const widestOf = (timing: SignificantFinancingTiming) =>
  ({
    timing,
    consideration: "9,999,999.99",
    years: "10",
    discountRate: "30.00",
    transactionPrice: "999,999,999.99",
    financingComponent: "999,999,999.99",
    firstYearInterest: "999,999,999.99",
    firstYearClosing: "999,999,999.99",
    lastYearInterest: "999,999,999.99",
    lastYearClosing: "999,999,999.99",
  }) satisfies SignificantFinancingClaimFigures;
/** The demo answer's structure filled with the widest figures, for one combination. */
function widestAnswer(language: "zh" | "en", teaching: boolean, combination: string) {
  const [timing, expedient, price] = combination.split("/");
  const figures = widestOf(timing as SignificantFinancingTiming);
  const claims = { expedient, price } as SignificantFinancingClaims;
  const body = [
    opening[language],
    significantFinancingFactsText(language, figures),
    ...significantFinancingClaimSentences(language, claims, figures),
  ].join(language === "zh" ? "" : " ");
  return `${body}${teaching ? principles[language] : ""}`;
}
/** The combination each language's bound is reached in. */
const widestCell = { zh: "deferred/notApplied/below", en: "advance/notApplied/above" };

it("the six reachable claim combinations each have a fixed witness", () => {
  const { expedient, price } = significantFinancingClaimValues;
  const all = significantFinancingTimings.flatMap((t) =>
    expedient.flatMap((e) => price.map((p) => `${t}/${e}/${p}`)),
  );
  expect(six.every((cell) => all.includes(cell))).toBe(true);
  expect([...new Set(answered.map(([, input]) => combinationOf(input)))].sort()).toEqual(six);
});

it("D990: the search's starts cover all six claim combinations", () => {
  const entry = searchEntries.find(({ scope }) => scope === "significantFinancing");
  if (!entry?.claim) throw new Error("significantFinancing is not registered with its claims");
  const seen = startsOf(entry).map(({ inputs }) =>
    combinationOf(inputs as SignificantFinancingInput),
  );
  expect([...new Set(seen)].sort()).toEqual(six);
});

it("D990: the structural bounds are the widest answer in the widest cell, 36 under", () => {
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false]) {
      const lengths = six.map((cell) => widestAnswer(language, teaching, cell).length);
      expect(Math.max(...lengths)).toBe(boundOf(language, teaching));
      expect(lengths[six.indexOf(widestCell[language])]).toBe(boundOf(language, teaching));
    }
  expect(aiInterpretLimits.answer - bounds["en+principles"]).toBe(36);
});

it("D990: every fixed answer is within the task book's structural bounds", () => {
  for (const [, input] of answered)
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false])
        expect(answer(language, input, teaching).length).toBeLessThanOrEqual(
          boundOf(language, teaching),
        );
});
