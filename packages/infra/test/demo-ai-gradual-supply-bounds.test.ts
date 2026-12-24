// FAMA-95 (D1353) AC 6, D990: the demo answer's structural bounds — every claim pair with every
// placeholder at its widest, in both languages, with and without the teaching paragraph — the
// measured maximum over the sample and its contrasts, and the search's starts covering all six
// claim pairs.
import {
  type AiInterpretContext,
  aiInterpretLimits,
  type GradualSupplyClaims,
  type GradualSupplyInput,
  gradualSupplyClaimValues,
  gradualSupplyFields,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { gradualSupplyContext } from "./support/demo-answer-cases-gradual-supply.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { everyAnswer, named } from "./support/gradual-supply-answers.ts";

type Combination = `${GradualSupplyClaims["cheaper"]}/${GradualSupplyClaims["tradeOff"]}`;

const combinations: GradualSupplyClaims[] = gradualSupplyClaimValues.cheaper.flatMap((cheaper) =>
  gradualSupplyClaimValues.tradeOff.map((tradeOff) => ({ cheaper, tradeOff })),
);
const nameOf = ({ cheaper, tradeOff }: GradualSupplyClaims): Combination =>
  `${cheaper}/${tradeOff}`;

/** recompute-fama95.py `widest`: the raw value behind each field's widest placeholder. */
const widestField = (field: string) => {
  if (field === "annualDemand") return "9999999";
  if (field === "carryingRate") return "100";
  return "999999.99";
};

/** recompute-fama95.py 占位上界: each result placeholder at its widest, ungrouped. */
const inventoryCost = "4472135686.67";
const acquisitionCost = "9999998900000.01";
const totalCost = "10004471035686.68";
const column = { carryingCost: "0", peakStock: "0", averageStock: "0", lotsPerYear: "0" };
const widestResult = {
  make: {
    ...column,
    lot: "44721356866714.19",
    deliveryDays: "316227748624.31",
    ...{ inventoryCost, acquisitionCost, totalCost },
  },
  buy: { ...column, lot: "4472135709.03", inventoryCost, acquisitionCost, totalCost },
};

/**
 * Every placeholder as wide as the renderer can quote it (D1353 D990): annual demand 9,999,999,
 * daily quantities and money 999,999.99, the rate 100.00; the making lot 21 characters, the
 * buying lot 16, the delivery days 18, each inventory cost 16, acquisition cost 20, total 21.
 */
function lengthOf(language: "zh" | "en", teaching: boolean, claims: GradualSupplyClaims) {
  const input = Object.fromEntries(
    gradualSupplyFields.map((field) => [field, widestField(field)]),
  ) as GradualSupplyInput;
  const result = { ...widestResult, claims };
  const context = { scope: "gradualSupply", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoGradualSupply D990 bounds", () => {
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
    console.info("MA-44 structural bounds", bounds, "measured max", measured);
    expect(measured).toBeLessThanOrEqual(bounds["en+principles"] ?? 0);
    // The task book's bounds (recompute-fama95.py); margin 39.
    expect(bounds).toEqual({ "zh+principles": 653, zh: 463, "en+principles": 1161, en: 764 });
    const only: Combination[] = ["same/yes"];
    expect(widest).toEqual({ "zh+principles": only, zh: only, "en+principles": only, en: only });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(39);
  });

  it("D990: the search's starts cover all 6 claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "gradualSupply");
    if (!entry?.claim) throw new Error("gradualSupply is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as GradualSupplyInput);
    const seen = starts.map((input) => nameOf(gradualSupplyContext(input).result.claims));
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
