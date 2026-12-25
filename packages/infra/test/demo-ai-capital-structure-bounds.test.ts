// FAMA-99 (D1365) AC 6, D990: the demo answer's structural bounds — every claim pair with every
// placeholder at its widest, in both languages, with and without the teaching paragraph — the
// measured maximum over the sample and its contrasts, and the search's starts covering all eight
// claim pairs.
import {
  type AiInterpretContext,
  aiInterpretLimits,
  type CapitalStructureClaims,
  type CapitalStructureInput,
  capitalStructureClaimValues,
  capitalStructureFields,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { everyAnswer, named } from "./support/capital-structure-answers.ts";
import { capitalStructureContext } from "./support/demo-answer-cases-capital-structure.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

type Claims = CapitalStructureClaims;
type Combination = `${Claims["best"]}/${Claims["leverage"]}`;

const combinations: Claims[] = capitalStructureClaimValues.best.flatMap((best) =>
  capitalStructureClaimValues.leverage.map((leverage) => ({ best, leverage })),
);
const nameOf = ({ best, leverage }: Claims): Combination => `${best}/${leverage}`;

/**
 * recompute-fama99.py 各占位最宽: the raw value behind each field's widest placeholder. The three
 * plans are the same, so a tie names all three (三方并列), the widest tie sentence.
 */
const widestField = (field: string) => {
  if (field === "taxRate") return "50";
  if (field === "riskFree") return "20";
  if (field === "marketReturn") return "40";
  if (field.startsWith("debtRate")) return "30";
  if (field.startsWith("beta")) return "5";
  return "999999999.99";
};

/** recompute-fama99.py: each result placeholder at its widest, ungrouped (24 grouped). */
const money = "9999999999999999.99";
const plan = {
  costOfEquity: "200.00",
  equityValue: money,
  enterpriseValue: money,
  weightedAverageCost: "200.00",
};
const widestResult = {
  plan1: plan,
  plan2: plan,
  plan3: plan,
  afterTaxEbit: "999999999.99",
  leverageGain: money,
};

/**
 * Every placeholder as wide as the renderer can quote it (D1365 D990): input money
 * 999,999,999.99 (14 characters), the rates 50.00, 20.00 and 40.00; each calculated amount 24
 * characters, each percentage 200.00 and the after-tax EBIT 999,999,999.99.
 */
function lengthOf(language: "zh" | "en", teaching: boolean, claims: Claims) {
  const input = Object.fromEntries(
    capitalStructureFields.map((field) => [field, widestField(field)]),
  ) as CapitalStructureInput;
  const result = { ...widestResult, claims };
  const context = { scope: "capitalStructure", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoCapitalStructure D990 bounds", () => {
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
    console.info("MA-46 structural bounds", bounds, "measured max", measured);
    expect(measured).toBeLessThanOrEqual(bounds["en+principles"] ?? 0);
    // The task book's bounds (recompute-fama99.py); margin 54.
    expect(bounds).toEqual({ "zh+principles": 575, zh: 433, "en+principles": 1146, en: 753 });
    // The script names tie/adds in every cell: the three-plan tie and the quoted gain.
    const tieAdds: Combination[] = ["tie/adds"];
    expect(widest).toEqual({
      "zh+principles": tieAdds,
      zh: tieAdds,
      "en+principles": tieAdds,
      en: tieAdds,
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(54);
  });

  it("D990: the search's starts cover all 8 claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "capitalStructure");
    if (!entry?.claim) throw new Error("capitalStructure is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as CapitalStructureInput);
    const seen = starts.map((input) => nameOf(capitalStructureContext(input).result.claims));
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
