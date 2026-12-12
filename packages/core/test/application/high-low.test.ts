// FAMA-51 (D1166) AC 1–3: MA-21's hand-calculated figures and contrasts 2–19 in every key and its
// order; case 11's tie and the field rules, field issues before `tie`; the strict wire schema; and
// each claim value against its counterexample, decided from unrounded facts. Properties over
// random input are in high-low-properties.test.ts.
import {
  calculateHighLow,
  type HighLowInput,
  highLowClaimText,
  highLowInputSchema,
} from "@erp/core/application";
import {
  ma21Contrasts as contrasts,
  ma21FieldErrors,
  ma21HighLow as ma21,
  ma21Inputs,
  ma21Tie,
  withMa21Cell,
} from "@erp/core/textbook";
import { beforeAll, describe, expect, it, vi } from "vitest";

const codesOf = (input: HighLowInput) => {
  const result = calculateHighLow(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
};
const claimsOf = (name: keyof typeof contrasts) => {
  const result = calculateHighLow(contrasts[name].inputs);
  if (result.status !== "calculated") throw new Error(`no figures for ${name}`);
  return result.claims;
};

describe("MA-21 high-low method", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateHighLow(ma21.inputs))).toBe(JSON.stringify(ma21.expected));
  });

  it.each(Object.entries(contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateHighLow(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it("2: a costlier period elsewhere changes no figure, only the extremes claim", () => {
    const { claims, ...figures } = contrasts.costPeak.expected;
    const { claims: sample, ...shown } = ma21.expected;
    expect(figures).toEqual(shown);
    expect({ ...claims, extremes: sample.extremes }).toEqual(sample);
  });
});

describe("MA-21 tie and field rules", () => {
  it("11: periods 1 and 4 tie for the highest activity; nothing is calculated", () => {
    expect(calculateHighLow(ma21Tie)).toEqual({ status: "tie", highest: [1, 4], lowest: [] });
  });

  it("two periods of the same activity tie for both extremes", () => {
    const rows = [
      { activity: "5", cost: "1.00" },
      { activity: "5", cost: "2.00" },
    ];
    expect(calculateHighLow({ rows, forecast: null })).toEqual({
      status: "tie",
      highest: [1, 2],
      lowest: [1, 2],
    });
  });

  it("a field issue anywhere is reported alone, before any tie", () => {
    const tiedAndBroken = { ...ma21Tie, forecast: "6500.5" };
    expect(codesOf(tiedAndBroken)).toEqual(["forecast invalid"]);
  });

  it("each field by its own rule, in the order of the form", () => {
    expect(codesOf(ma21FieldErrors)).toEqual([
      "rows.0.activity required",
      "rows.1.activity invalid",
      "rows.3.cost invalid",
    ]);
    const cell = (activity: string, cost = "1.00") => withMa21Cell(6, { activity, cost });
    expect(codesOf(cell("1000000000"))).toEqual(["rows.5.activity out_of_range"]);
    expect(codesOf(cell("-1"))).toEqual(["rows.5.activity invalid"]);
    expect(codesOf(cell("4500", ""))).toEqual(["rows.5.cost required"]);
    expect(codesOf(cell("4500", "1000000000.00"))).toEqual(["rows.5.cost out_of_range"]);
    expect(codesOf(cell("0", "0"))).toEqual([]);
    expect(codesOf({ ...ma21Inputs, forecast: " " })).toEqual(["forecast invalid"]);
    expect(codesOf({ ...ma21Inputs, forecast: "1000000000" })).toEqual(["forecast out_of_range"]);
  });

  it("the wire schema takes exactly the inputs and carries the codes, then the tie", () => {
    const fails = (input: unknown) => !highLowInputSchema.safeParse(input).success;
    expect(fails({ ...ma21Inputs, result: ma21.expected })).toBe(true);
    expect(fails({ rows: ma21Inputs.rows })).toBe(true);
    expect(fails({ ...ma21Inputs, rows: ma21Inputs.rows.slice(0, 1) })).toBe(true);
    expect(fails({ ...ma21Inputs, rows: Array(13).fill(ma21Inputs.rows[0]) })).toBe(true);
    expect(fails({ ...ma21Inputs, rows: [{ ...ma21Inputs.rows[0], name: "x" }] })).toBe(true);
    expect(fails({ ...ma21Inputs, forecast: "1".repeat(21) })).toBe(true);
    const twelve = Array.from({ length: 12 }, (_, at) => ({ activity: `${at}`, cost: "1.00" }));
    expect(highLowInputSchema.parse({ rows: twelve, forecast: null })).toEqual({
      rows: twelve,
      forecast: null,
    });
    const messages = (input: unknown) =>
      highLowInputSchema.safeParse(input).error?.issues.map(({ path, message }) => [path, message]);
    expect(messages(ma21FieldErrors)?.[0]).toEqual([["rows", 0, "activity"], "required"]);
    expect(messages(ma21Tie)).toEqual([[["rows"], "tie"]]);
  });
});

describe("MA-21 claims (S63 rules 23, 27 and 31)", () => {
  // Each value with the cases the task book gives as its own (case 1 is `sample`).
  it.each([
    ["variable", "positive", "costPeak"],
    ["variable", "positiveRoundsToZero", "tinyPositiveRate"],
    ["variable", "zero", "flat"],
    ["variable", "negativeRoundsToZero", "tinyNegativeRate"],
    ["variable", "negative", "negativeRate"],
    ["fixed", "positive", "costPeak"],
    ["fixed", "positiveRoundsToZero", "tinyPositiveFixed"],
    ["fixed", "zero", "zeroFixed"],
    ["fixed", "negativeRoundsToZero", "tinyNegativeFixed"],
    ["fixed", "negative", "negativeFixed"],
    ["extremes", "different", "costPeak"],
    ["extremes", "different", "flat"],
    ["prediction", "notEntered", "notEntered"],
    ["prediction", "withinRange", "atLowest"],
    ["prediction", "outsideRange", "outsideRange"],
  ] as const)("%s is %s in %s", (claim, value, name) => {
    expect(claimsOf(name)[claim]).toBe(value);
  });

  it("10 and 19: a shown 0.00 is still a positive or a negative fixed cost", () => {
    expect(contrasts.tinyPositiveFixed.expected.fixedCost).toBe("0.00");
    expect(claimsOf("tinyPositiveFixed").fixed).toBe("positiveRoundsToZero");
    expect(contrasts.tinyNegativeFixed.expected.fixedCost).toBe("0.00");
    expect(claimsOf("tinyNegativeFixed").fixed).toBe("negativeRoundsToZero");
  });

  it("16: all costs zero share one sentence, and the fixed line says nothing", () => {
    const text = highLowClaimText("zh", claimsOf("allZero"), {
      variableRate: "0.0000",
      fixedCost: "0.00",
      lowActivity: "0",
      highActivity: "1",
    });
    expect(text.variable).toBe("两期成本都为 0，没有可分解的固定或变动成本，应检查数据。");
    expect(text.fixed).toBe("");
    expect(text.prediction).toBe("");
  });
});

/**
 * Fresh modules whose `highLowClaims` counts its calls: the claims are decided once inside each
 * `calculateHighLow`, so the count is the number of calculations. The reset keeps a shard that
 * loaded the modules earlier from bypassing the counter.
 */
async function countingModules() {
  const claims = "../../src/contracts/high-low-claims.ts";
  const calls = { count: 0 };
  vi.resetModules();
  vi.doMock(claims, async (original) => {
    const actual = await original<typeof import("../../src/contracts/high-low-claims.ts")>();
    return {
      ...actual,
      highLowClaims: (...args: Parameters<typeof actual.highLowClaims>) => {
        calls.count += 1;
        return actual.highLowClaims(...args);
      },
    };
  });
  const application = await import("../../src/application/index.ts");
  const { highLowScope } = await import("../../src/application/ai-interpret-scopes/high-low.ts");
  vi.doUnmock(claims);
  return { calls, application, highLowScope };
}

describe("MA-21 interpret calculates once (D1166)", () => {
  const request = {
    company: "AI",
    month: "2026-01",
    scope: { kind: "highLow", input: ma21.inputs },
    teaching: false,
    language: "zh",
  } as const;
  let modules: Awaited<ReturnType<typeof countingModules>>;
  beforeAll(async () => {
    modules = await countingModules();
  });

  it("accepts only validates, with no calculation, and rejects field issues and a tie", () => {
    const { calls, highLowScope } = modules;
    calls.count = 0;
    const withInput = (input: unknown) => ({ ...request, scope: { kind: "highLow", input } });
    expect(highLowScope.accepts(request as never)).toBe(true);
    expect(highLowScope.accepts(withInput(ma21FieldErrors) as never)).toBe(false);
    expect(highLowScope.accepts(withInput(ma21Tie) as never)).toBe(false);
    expect(calls.count).toBe(0);
  });

  it("a valid request is calculated exactly once on its way to the model", async () => {
    const { calls, application } = modules;
    const { AiInterpretService, readInterpretContext } = application;
    const port = { complete: async () => "answer" };
    const reads = { context: () => readInterpretContext(undefined as never, request as never) };
    calls.count = 0;
    const answer = await new AiInterpretService(reads, port as never).interpret(request as never);
    expect(answer).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });
});
