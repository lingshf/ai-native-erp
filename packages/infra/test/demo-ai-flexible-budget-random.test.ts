// AI-LEN-02 (D1162): the D990 guard for the MA-5 demo answer over random valid inputs. Each field
// takes a bound about four times in ten (10¹², or the smallest value it accepts) and otherwise a
// random number of digits and decimals. Every answer must fit the interpret limit, and every
// quoted amount must stay within the integer digits the structural bound assumes.
import { aiInterpretLimits, type AiInterpretContext } from "@erp/core/application";
import {
  calculateFlexibleBudget,
  type FlexibleBudgetInputKey,
  type FlexibleBudgetInputs,
  flexibleBudgetInputKeys,
  flexibleBudgetQuantityKeys,
} from "@erp/core/contracts/flexible-budget";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { integerDigits, quotedAmounts } from "./support/flexible-budget-bound.ts";

const SEED = 0x4d4135; // "MA5"
const INPUT_COUNT = 2000;
const BOUND_SHARE = 0.4;
const LIMIT = "1000000000000";
const positiveKeys: ReadonlySet<FlexibleBudgetInputKey> = new Set([
  "budgetUnits",
  "standardHoursPerUnit",
]);

/** mulberry32: a small seeded generator, so every run draws the same inputs. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInputs(random: () => number): FlexibleBudgetInputs {
  const below = (count: number) => Math.floor(random() * count);
  const digits = (count: number) => Array.from({ length: count }, () => below(10)).join("");
  const field = (key: FlexibleBudgetInputKey) => {
    const places = flexibleBudgetQuantityKeys.has(key) ? 6 : 2;
    const smallest = positiveKeys.has(key) ? `0.${"0".repeat(places - 1)}1` : "0";
    if (random() < BOUND_SHARE) return random() < 0.5 ? LIMIT : smallest;
    const integer = `${1 + below(9)}${digits(below(12))}`;
    const decimals = below(places + 1);
    return decimals ? `${integer}.${digits(decimals - 1)}${1 + below(9)}` : integer;
  };
  return Object.fromEntries(
    flexibleBudgetInputKeys.map((key) => [key, field(key)]),
  ) as FlexibleBudgetInputs;
}

describe("the MA-5 demo answer over random valid inputs", () => {
  it(`keeps ${INPUT_COUNT} inputs from seed ${SEED} within the limit and the digit bounds`, () => {
    const random = seededRandom(SEED);
    for (let drawn = 0; drawn < INPUT_COUNT; drawn++) {
      const inputs = randomInputs(random);
      const result = calculateFlexibleBudget(inputs);
      const shown = JSON.stringify(inputs);
      if (result.status !== "result") throw new Error(`invalid random input ${shown}`);
      for (const { name, amount, maxDigits } of quotedAmounts(result))
        expect(integerDigits(amount), `${name} ${amount} for ${shown}`).toBeLessThanOrEqual(
          maxDigits,
        );
      for (const language of ["zh", "en"] as const)
        for (const teaching of [true, false]) {
          const context = { scope: "flexibleBudget", language, teaching, inputs, result };
          const text = demoInterpretAnswer(context as AiInterpretContext);
          expect(text.length, `${language} ${teaching} for ${shown}`).toBeLessThanOrEqual(
            aiInterpretLimits.answer,
          );
        }
    }
  });
});
