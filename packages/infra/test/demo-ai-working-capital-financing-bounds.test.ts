// FAMA-91 (D1341) AC 6, D990: the demo answer's structural bounds — every reachable claim pair with
// every placeholder at its widest, in both languages, with and without the teaching paragraph —
// the measured maximum over the sample and its contrasts, and the search's starts covering all
// five reachable claim pairs (aggressive × none cannot occur: temporary debt at the trough means
// more of it at the peak).
import {
  type AiInterpretContext,
  aiInterpretLimits,
  type WorkingCapitalFinancingClaims,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingClaimValues,
  workingCapitalFinancingFields,
} from "@erp/core/application";
import { ma42Contrasts as cases } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { workingCapitalFinancingContext } from "./support/demo-answer-cases-working-capital-financing.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { everyAnswer, type Language, named } from "./support/working-capital-financing-answers.ts";

type Combination =
  `${WorkingCapitalFinancingClaims["strategy"]}/${WorkingCapitalFinancingClaims["peakBorrowing"]}`;

/** Every claim pair but aggressive × none, which no input reaches. */
const combinations: WorkingCapitalFinancingClaims[] =
  workingCapitalFinancingClaimValues.strategy.flatMap((strategy) =>
    workingCapitalFinancingClaimValues.peakBorrowing
      .filter((peakBorrowing) => strategy !== "aggressive" || peakBorrowing !== "none")
      .map((peakBorrowing) => ({ strategy, peakBorrowing })),
  );
const nameOf = ({ strategy, peakBorrowing }: WorkingCapitalFinancingClaims): Combination =>
  `${strategy}/${peakBorrowing}`;

/**
 * Every placeholder as wide as the renderer can quote it (D1341 D990, recompute-fama91.py
 * `widest`): every input 999,999,999.99, the long-term sources and the trough's idle funds
 * 2,999,999,999.97, the trough's temporary debt 999,999,999.99, the peak's 1,999,999,999.98 and
 * both ratios 100.00.
 */
function lengthOf(language: Language, teaching: boolean, claims: WorkingCapitalFinancingClaims) {
  const input = Object.fromEntries(
    workingCapitalFinancingFields.map((field) => [field, "999999999.99"]),
  ) as WorkingCapitalFinancingInput;
  const point = (temporaryDebt: string) => ({
    ...{ operatingCurrentAssets: "0.00", totalAssets: "0.00" },
    ...{ temporaryDebt, idleFunds: "2999999999.97", ratio: "100.00" },
  });
  const result = {
    ...{ longTermSources: "2999999999.97", claims },
    ...{ trough: point("999999999.99"), peak: point("1999999999.98") },
  };
  const context = {
    ...{ scope: "workingCapitalFinancing", language, teaching },
    ...{ input, result },
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** The widest claim pair in every cell: the conservative sentence and the peak's borrowing. */
const WIDEST: Combination[] = ["conservative/some"];

describe("demoWorkingCapitalFinancing D990 bounds", () => {
  it("D990 structural bound: every claim combination at the widest fits in both languages", () => {
    for (const text of everyAnswer(cases.widest.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds: Record<string, number> = {};
    const widest: Record<string, Combination[]> = {};
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}`;
        const lengths = combinations.map((claims) => lengthOf(language, teaching, claims));
        bounds[key] = Math.max(...lengths);
        widest[key] = combinations.filter((_, at) => lengths[at] === bounds[key]).map(nameOf);
      }
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-42 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama91.py); margin 91.
    expect(bounds).toEqual({ "zh+principles": 481, zh: 330, "en+principles": 1109, en: 696 });
    expect(widest).toEqual({
      "zh+principles": WIDEST,
      zh: WIDEST,
      "en+principles": WIDEST,
      en: WIDEST,
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(91);
  });

  it("D990: the search's starts cover all 5 reachable claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "workingCapitalFinancing");
    if (!entry?.claim) throw new Error("workingCapitalFinancing is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as WorkingCapitalFinancingInput);
    const seen = starts.map((input) => nameOf(workingCapitalFinancingContext(input).result.claims));
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
