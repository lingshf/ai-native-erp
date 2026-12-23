// FAMA-89 (D1337) AC 6, D990: the demo answer's structural bounds — every reachable claim pair with
// every placeholder at its widest, in both languages, with and without the teaching paragraph —
// the measured maximum over the sample and its contrasts, and the search's starts covering all
// eleven reachable claim pairs (zero × leverage cannot occur: with a zero spread the leverage
// effect is (R1 − i1) × (L1 − L0) = 0).
import {
  type AiInterpretContext,
  aiInterpretLimits,
  type ManagerialStatementAnalysisClaims,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisClaimValues,
  managerialStatementAnalysisFields,
} from "@erp/core/application";
import { ma41Contrasts as cases } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { managerialStatementAnalysisContext } from "./support/demo-answer-cases-managerial-statement-analysis.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import {
  everyAnswer,
  type Language,
  named,
} from "./support/managerial-statement-analysis-answers.ts";

type Combination =
  `${ManagerialStatementAnalysisClaims["spread"]}/${ManagerialStatementAnalysisClaims["mainDriver"]}`;

/** Every claim pair but zero × leverage, which no input reaches. */
const combinations: ManagerialStatementAnalysisClaims[] =
  managerialStatementAnalysisClaimValues.spread.flatMap((spread) =>
    managerialStatementAnalysisClaimValues.mainDriver
      .filter((mainDriver) => spread !== "zero" || mainDriver !== "leverage")
      .map((mainDriver) => ({ spread, mainDriver })),
  );
const nameOf = ({ spread, mainDriver }: ManagerialStatementAnalysisClaims): Combination =>
  `${spread}/${mainDriver}`;

/**
 * Every placeholder as wide as the renderer can quote it (D1337 D990, recompute-fama89.py
 * `widest`): every input 999,999,999.99, RNOA 10,000.00% both years, the interest rate 100.00%,
 * leverage 100.00, ROE 1,010,000.00% both years, the change -1,020,000.00, the effects
 * -1,010,000.00, -10,000.00 and -1,000,000.00, the spread 10,000.00%.
 */
function lengthOf(
  language: Language,
  teaching: boolean,
  claims: ManagerialStatementAnalysisClaims,
) {
  const input = Object.fromEntries(
    managerialStatementAnalysisFields.map((field) => [field, "999999999.99"]),
  ) as ManagerialStatementAnalysisInput;
  const year = (spread: string) => ({
    ...{ equity: "0.01", netProfit: "0.00", operatingMargin: "0.00", turnover: "0.00" },
    ...{ returnOnNetOperatingAssets: "10000.00", interestRate: "100.00", spread },
    ...{ leverage: "100.00", leverageContribution: "0.00", returnOnEquity: "1010000.00" },
  });
  const result = {
    prior: year("0.00"),
    current: year("10000.00"),
    steps: { afterOperating: "0.00", afterInterestRate: "0.00" },
    effects: {
      ...{ operating: "-1010000.00", interestRate: "-10000.00" },
      ...{ leverage: "-1000000.00", total: "-1020000.00" },
    },
    claims,
  };
  const context = {
    ...{ scope: "managerialStatementAnalysis", language, teaching },
    ...{ input, result },
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** The widest claim pairs: zh's spread sentences are equally long, the RNOA driver's longest. */
const WIDEST_ZH: Combination[] = ["positive/operating", "negative/operating"];
const WIDEST_EN: Combination[] = ["negative/interestRate"];

describe("demoManagerialStatementAnalysis D990 bounds", () => {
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
    console.info("MA-41 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama89.py); margin 29.
    expect(bounds).toEqual({ "zh+principles": 704, zh: 560, "en+principles": 1171, en: 855 });
    expect(widest).toEqual({
      "zh+principles": WIDEST_ZH,
      zh: WIDEST_ZH,
      "en+principles": WIDEST_EN,
      en: WIDEST_EN,
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(29);
  });

  it("D990: the search's starts cover all 11 reachable claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "managerialStatementAnalysis");
    if (!entry?.claim)
      throw new Error("managerialStatementAnalysis is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as ManagerialStatementAnalysisInput);
    const seen = starts.map((input) =>
      nameOf(managerialStatementAnalysisContext(input).result.claims),
    );
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
