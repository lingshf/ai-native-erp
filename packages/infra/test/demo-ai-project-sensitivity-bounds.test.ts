// FAMA-87 (D1332) AC 6, D990: the demo answer's structural bounds — every claim pair with every
// placeholder at its widest, in both languages, with and without the teaching paragraph — the
// measured maximum over the sample and its contrasts, and the search's starts covering all six
// claim pairs.
import {
  type AiInterpretContext,
  aiInterpretLimits,
  type ProjectSensitivityClaims,
  type ProjectSensitivityInput,
  projectSensitivityClaimValues,
  projectSensitivityVariables,
} from "@erp/core/application";
import { ma40Contrasts as cases } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { projectSensitivityContext } from "./support/demo-answer-cases-project-sensitivity.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { everyAnswer, type Language, named } from "./support/project-sensitivity-answers.ts";

type Combination =
  `${ProjectSensitivityClaims["runnerUp"]}/${ProjectSensitivityClaims["adverseTen"]["kind"]}`;

/** Every claim pair; a fragile result names all five variables, the widest list. */
const combinations: ProjectSensitivityClaims[] = projectSensitivityClaimValues.runnerUp.flatMap(
  (runnerUp) =>
    projectSensitivityClaimValues.adverseTen.map((kind) => ({
      runnerUp,
      adverseTen: { kind, variables: kind === "fragile" ? [...projectSensitivityVariables] : [] },
    })),
);
const nameOf = ({ runnerUp, adverseTen }: ProjectSensitivityClaims): Combination =>
  `${runnerUp}/${adverseTen.kind}`;

/**
 * Every placeholder as wide as the renderer can quote it (D1332 D990): the large amounts
 * 9,999,999.99, the unit amounts 9,999.99, Q 99,999, n 10, percentages 99.99, NPV 99,999,999.90,
 * the cash flow 219,988,999.78, A 9.9945, the coefficients ±10000.00, the price's break-even
 * 109,999.89 and its change -1000.00; a fragile list names all five variables.
 */
function lengthOf(language: Language, teaching: boolean, claims: ProjectSensitivityClaims) {
  const [large, unit, rate] = ["9999999.99", "9999.99", "99.99"];
  const input = {
    ...{ investment: large, life: "10", volume: "99999", price: unit },
    ...{ unitVariableCost: unit, fixedCost: large, taxRate: rate, discountRate: rate },
  };
  const row = (coefficient: string) => ({
    ...{ breakEven: "109999.89", change: "-1000.00", npvAtTenPercent: "0.00", coefficient },
  });
  const result = {
    ...{ contributionMargin: unit, depreciation: large, operatingCashFlow: "219988999.78" },
    ...{ netPresentValue: "99999999.90", annuityFactor: "9.9945" },
    variables: {
      ...{ price: row("10000.00"), volume: row("10000.00"), unitVariableCost: row("-10000.00") },
      ...{ fixedCost: row("-10000.00"), investment: row("-10000.00") },
    },
    claims,
  };
  const context = { scope: "projectSensitivity", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoProjectSensitivity D990 bounds", () => {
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
    console.info("MA-40 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama87.py): widest at tie/fragile in both languages;
    // margin 124.
    expect(bounds).toEqual({ "zh+principles": 523, zh: 434, "en+principles": 1076, en: 846 });
    expect(widest).toEqual({
      "zh+principles": ["tie/fragile"],
      zh: ["tie/fragile"],
      "en+principles": ["tie/fragile"],
      en: ["tie/fragile"],
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(124);
  });

  it("D990: the search's starts cover all 6 claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "projectSensitivity");
    if (!entry?.claim) throw new Error("projectSensitivity is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as ProjectSensitivityInput);
    const seen = starts.map((input) => nameOf(projectSensitivityContext(input).result.claims));
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
