// FAMA-97 (D1362) AC 6, D990: the demo answer's structural bounds — every claim pair with every
// placeholder at its widest, in both languages, with and without the teaching paragraph — the
// measured maximum over the sample and its contrasts, and the search's starts covering all eight
// claim pairs.
import {
  type AiInterpretContext,
  aiInterpretLimits,
  type UnequalLifeProjectsClaims,
  type UnequalLifeProjectsInput,
  unequalLifeProjectsClaimValues,
  unequalLifeProjectsFields,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { unequalLifeProjectsContext } from "./support/demo-answer-cases-unequal-life-projects.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { everyAnswer, named } from "./support/unequal-life-projects-answers.ts";

type Claims = UnequalLifeProjectsClaims;
type Combination = `${Claims["choice"]}/${Claims["naive"]}`;

const combinations: Claims[] = unequalLifeProjectsClaimValues.choice.flatMap((choice) =>
  unequalLifeProjectsClaimValues.naive.map((naive) => ({ choice, naive })),
);
const nameOf = ({ choice, naive }: Claims): Combination => `${choice}/${naive}`;

/** recompute-fama97.py 各占位最宽: the raw value behind each field's widest placeholder. */
const widestField = (field: string) => {
  if (field === "lifeA") return "20";
  if (field === "lifeB") return "19";
  if (field === "discountRate") return "50";
  return "9999999.99";
};

/** recompute-fama97.py: each result placeholder at its widest, ungrouped (15 grouped). */
const money = "-104713045.10";
const project = (timesInvested: string) => ({
  annuityFactor: "99.9999",
  netPresentValue: money,
  equivalentAnnuity: money,
  commonPeriodValue: money,
  timesInvested,
});
const widestResult = { projectA: project("19"), projectB: project("20"), commonLife: "380" };

/**
 * Every placeholder as wide as the renderer can quote it (D1362 D990): input money 9,999,999.99
 * (12 characters), the rate 50.00, lives 20 and 19; each factor 7 characters, each calculated
 * amount 15, the common period 380 and the times invested 19 and 20.
 */
function lengthOf(language: "zh" | "en", teaching: boolean, claims: Claims) {
  const input = Object.fromEntries(
    unequalLifeProjectsFields.map((field) => [field, widestField(field)]),
  ) as UnequalLifeProjectsInput;
  const result = { ...widestResult, claims };
  const context = { scope: "unequalLifeProjects", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoUnequalLifeProjects D990 bounds", () => {
  it("D990 structural bound: every claim combination at the widest fits in both languages", () => {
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
    console.info("MA-45 structural bounds", bounds, "measured max", measured);
    expect(measured).toBeLessThanOrEqual(bounds["en+principles"] ?? 0);
    // The task book's bounds (recompute-fama97.py); margin 35.
    expect(bounds).toEqual({ "zh+principles": 564, zh: 432, "en+principles": 1165, en: 751 });
    // The script names projectB/misleads; projectA/misleads is exactly as long, the two choice
    // sentences being mirror images.
    const both: Combination[] = ["projectA/misleads", "projectB/misleads"];
    expect(widest).toEqual({ "zh+principles": both, zh: both, "en+principles": both, en: both });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(35);
  });

  it("D990: the search's starts cover all 8 claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "unequalLifeProjects");
    if (!entry?.claim) throw new Error("unequalLifeProjects is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as UnequalLifeProjectsInput);
    const seen = starts.map((input) => nameOf(unequalLifeProjectsContext(input).result.claims));
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
