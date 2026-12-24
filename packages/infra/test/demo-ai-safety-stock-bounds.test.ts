// FAMA-93 (D1348) AC 6, D990: the demo answer's structural bounds — every claim pair with every
// placeholder at its widest, in both languages, with and without the teaching paragraph — the
// measured maximum over the sample and its contrasts, and the search's starts covering all four
// claim pairs.
import {
  type AiInterpretContext,
  aiInterpretLimits,
  type SafetyStockClaims,
  type SafetyStockInput,
  safetyStockClaimValues,
  safetyStockFields,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { safetyStockContext } from "./support/demo-answer-cases-safety-stock.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { everyAnswer, named } from "./support/safety-stock-answers.ts";

type Combination = `${SafetyStockClaims["safetyStock"]}/${SafetyStockClaims["stockout"]}`;

const combinations: SafetyStockClaims[] = safetyStockClaimValues.safetyStock.flatMap(
  (safetyStock) => safetyStockClaimValues.stockout.map((stockout) => ({ safetyStock, stockout })),
);
const nameOf = ({ safetyStock, stockout }: SafetyStockClaims): Combination =>
  `${safetyStock}/${stockout}`;

/** recompute-fama93.py `widest`: the raw value behind each field's widest placeholder. */
const widestField = (field: string) => {
  if (field === "ordersPerYear") return "9999.99";
  if (field.startsWith("demand")) return "9999999";
  if (field.startsWith("probability")) return "100";
  return "999999.99";
};

/**
 * Every placeholder as wide as the renderer can quote it (D1348 D990): orders 9,999.99, unit
 * costs 999,999.99, demand levels 9,999,999 and probabilities 100.00%; every quantity 12
 * characters (9,999,999.00), the safety stock 2,499,999.75 and every cost 25 characters.
 */
function lengthOf(language: "zh" | "en", teaching: boolean, claims: SafetyStockClaims) {
  const input = Object.fromEntries(
    safetyStockFields.map((field) => [field, widestField(field)]),
  ) as SafetyStockInput;
  const cost = "99999999999999999.99";
  const option = {
    ...{ safetyStock: "2499999.75", reorderPoint: "9999999.00", expectedShortage: "9999999.00" },
    ...{ stockoutCost: cost, carryingCost: cost, totalCost: cost },
  };
  const result = { meanDemand: "9999999.00", options: [option], lowest: option, claims };
  const context = { scope: "safetyStock", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoSafetyStock D990 bounds", () => {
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
    console.info("MA-43 structural bounds", bounds, "measured max", measured);
    expect(measured).toBeLessThanOrEqual(bounds["en+principles"] ?? 0);
    // The task book's bounds (recompute-fama93.py); margin 66.
    expect(bounds).toEqual({ "zh+principles": 549, zh: 402, "en+principles": 1134, en: 725 });
    const only: Combination[] = ["positive/none"];
    expect(widest).toEqual({ "zh+principles": only, zh: only, "en+principles": only, en: only });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(66);
  });

  it("D990: the search's starts cover all 4 claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "safetyStock");
    if (!entry?.claim) throw new Error("safetyStock is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as SafetyStockInput);
    const seen = starts.map((input) => nameOf(safetyStockContext(input).result.claims));
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
