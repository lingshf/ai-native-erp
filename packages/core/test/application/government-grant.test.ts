// FAMA-52 (D1173) AC 1–3: FA-26's hand-calculated figures and contrasts 2–6 and 10–12 in every key
// and its order, the full rows of cases 11 and 12; the field rules of cases 7–9, R's error
// suppressing `grant_exceeds`; the strict wire schema; and each claim value against its
// counterexample. Properties over random input are in government-grant-properties.test.ts.
import {
  calculateGovernmentGrant,
  type GovernmentGrantFigures,
  type GovernmentGrantInput,
  governmentGrantClaimText,
  governmentGrantContextResult,
  governmentGrantInputSchema,
} from "@erp/core/application";
import {
  fa26Contrasts as contrasts,
  fa26FieldErrors as errors,
  fa26GovernmentGrant as fa26,
  fa26Inputs,
  withFa26,
} from "@erp/core/textbook";
import { beforeAll, describe, expect, it, vi } from "vitest";

const figuresOf = (input: GovernmentGrantInput): GovernmentGrantFigures => {
  const result = calculateGovernmentGrant(input);
  if (result.status !== "calculated") throw new Error("no figures");
  return result;
};
const codesOf = (input: GovernmentGrantInput) => {
  const result = calculateGovernmentGrant(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
};
/** The figures in the textbook's shape: year 1, totals, years, the non-zero differences, claims. */
function expectationOf(input: GovernmentGrantInput) {
  const figures = figuresOf(input);
  const { firstYear, totals, years, claims } = governmentGrantContextResult(figures);
  const differences = figures.schedule
    .filter(({ difference }) => difference !== "0.00")
    .map(({ year, difference }) => [year, difference]);
  return { firstYear, totals, years, differences, claims };
}
const column = (input: GovernmentGrantInput, key: keyof GovernmentGrantFigures["totals"]) =>
  figuresOf(input).schedule.map((row) => row[key]);

describe("FA-26 government grants", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(expectationOf(fa26.inputs))).toBe(JSON.stringify(fa26.expected));
    expect(figuresOf(fa26.inputs).totals.difference).toBe("0.00");
  });

  it.each(Object.entries(contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(expectationOf(contrast.inputs))).toBe(JSON.stringify(contrast.expected));
  });

  it("11: a grant of one cent is spread too, the net method moving with it", () => {
    const { inputs } = contrasts.oneCent;
    expect(column(inputs, "release")).toEqual(["0.00", "0.01", "0.00"]);
    expect(column(inputs, "netDepreciation")).toEqual([
      "333333333.33",
      "333333333.32",
      "333333333.33",
    ]);
    expect(column(inputs, "grossNet")).toEqual(column(inputs, "netDepreciation"));
  });

  it("12: two cents over three years, year 2's gross net −0.01 and the net method never negative", () => {
    const { inputs } = contrasts.tiny;
    expect(column(inputs, "grossDepreciation")).toEqual(["0.01", "0.00", "0.01"]);
    expect(column(inputs, "release")).toEqual(["0.00", "0.01", "0.00"]);
    expect(column(inputs, "grossNet")).toEqual(["0.01", "-0.01", "0.01"]);
    expect(column(inputs, "netDepreciation")).toEqual(["0.00", "0.01", "0.00"]);
    expect(column(inputs, "difference")).toEqual(["0.01", "-0.02", "0.01"]);
  });

  it("10: the widest input fills 50 rows and only year 26's gross net is negative", () => {
    const grossNets = column(contrasts.widest.inputs, "grossNet");
    expect(grossNets).toHaveLength(50);
    expect(grossNets.flatMap((net, at) => (net.startsWith("-") ? [[at + 1, net]] : []))).toEqual([
      [26, "-0.01"],
    ]);
  });
});

describe("FA-26 field rules", () => {
  it.each([
    ["grantExceeds", ["grant grant_exceeds"]],
    ["residualNotBelowCost", ["residual out_of_range"]],
    ["noLife", ["life out_of_range"]],
    ["longLife", ["life out_of_range"]],
    ["fractionOfAYear", ["life invalid"]],
    ["threePlaces", ["cost invalid"]],
  ] as const)("%s carries %j", (name, codes) => {
    expect(codesOf(errors[name])).toEqual(codes);
  });

  it("each field by its own rule; grant_exceeds waits for every field", () => {
    expect(codesOf(withFa26({ cost: "" }))).toEqual(["cost required"]);
    expect(codesOf(withFa26({ cost: "0" }))).toEqual(["cost out_of_range"]);
    expect(codesOf(withFa26({ cost: "1000000000.00" }))).toEqual(["cost out_of_range"]);
    expect(codesOf(withFa26({ residual: "x" }))).toEqual(["residual invalid"]);
    expect(codesOf(withFa26({ residual: "-1" }))).toEqual(["residual out_of_range"]);
    expect(codesOf(withFa26({ life: "" }))).toEqual(["life required"]);
    expect(codesOf(withFa26({ grant: "0" }))).toEqual(["grant out_of_range"]);
    expect(codesOf(withFa26({ life: "0", grant: "1200000.01" }))).toEqual(["life out_of_range"]);
    expect(codesOf(withFa26({ grant: "1200000.00" }))).toEqual([]);
  });

  it("the wire schema takes exactly the four inputs and carries the codes", () => {
    const fails = (input: unknown) => !governmentGrantInputSchema.safeParse(input).success;
    expect(fails({ ...fa26Inputs, result: fa26.expected })).toBe(true);
    expect(fails({ cost: fa26Inputs.cost, residual: "0", life: "10" })).toBe(true);
    expect(fails({ ...fa26Inputs, name: "x" })).toBe(true);
    expect(fails({ ...fa26Inputs, grant: "1".repeat(21) })).toBe(true);
    expect(fails({ ...fa26Inputs, life: 10 })).toBe(true);
    expect(governmentGrantInputSchema.parse(fa26Inputs)).toEqual(fa26Inputs);
    const messages = (input: unknown) =>
      governmentGrantInputSchema
        .safeParse(input)
        .error?.issues.map(({ path, message }) => [path, message]);
    expect(messages(errors.grantExceeds)).toEqual([[["grant"], "grant_exceeds"]]);
    expect(messages(errors.residualNotBelowCost)).toEqual([[["residual"], "out_of_range"]]);
  });
});

describe("FA-26 claims (S63 rules 23, 27 and 31)", () => {
  const all = [fa26, ...Object.values(contrasts)].map(({ inputs }) => figuresOf(inputs).claims);

  it("only the four reachable combinations occur, and each does", () => {
    const combos = new Set(all.map((c) => `${c.effect} ${c.coverage} ${c.grossNegative}`));
    expect([...combos].sort()).toEqual([
      "roundingOnly partial none",
      "roundingOnly partial rounding",
      "sameEveryYear full none",
      "sameEveryYear partial none",
    ]);
  });

  it("a first year is given exactly with a non-zero count", () => {
    for (const claims of all) {
      expect(claims.firstDifferentYear === null).toBe(claims.differentYears === 0);
      expect(claims.firstNegativeYear === null).toBe(claims.negativeYears === 0);
    }
  });

  it.each([
    ["zh", "sample", "两种方法每年计入损益的金额相同", "净额法按扣除补助后的 600000.00 计提折旧。"],
    [
      "en",
      "sample",
      "Both methods put the same amount",
      "The net method depreciates the 600000.00",
    ],
    ["zh", "full", "两种方法每年计入损益的金额相同", "资产只剩残值 200000.00。"],
    [
      "en",
      "full",
      "Both methods put the same amount",
      "keeps only its residual value of 200000.00.",
    ],
    ["zh", "sevenYears", "第 1 年起有 7 年相差", "净额法按扣除补助后的 150000.00 计提折旧。"],
    [
      "en",
      "sevenYears",
      "they differ in 7 years from year 1",
      "The net method depreciates the 150000.00",
    ],
  ] as const)("%s %s: effect then coverage", (language, name, effect, coverage) => {
    const { inputs } = name === "sample" ? fa26 : contrasts[name];
    const { totals, claims } = governmentGrantContextResult(figuresOf(inputs));
    const residual = name === "full" ? "200000.00" : "0.00";
    const text = governmentGrantClaimText(language, claims, {
      netBase: totals.netDepreciation,
      residual,
    });
    expect(text.effect).toContain(effect);
    expect(text.coverage).toContain(coverage);
    expect(text.grossNegative).toBe("");
  });

  it("a rounding negative names its year; none says nothing", () => {
    const { totals, claims } = governmentGrantContextResult(figuresOf(contrasts.tiny.inputs));
    const text = governmentGrantClaimText("zh", claims, {
      netBase: totals.netDepreciation,
      residual: "0.00",
    });
    expect(
      governmentGrantClaimText("en", claims, { netBase: "0.01", residual: "0.00" }).grossNegative,
    ).toMatch(/ depreciates in 1 year from year 2, /);
    expect(text.grossNegative).toBe(
      "按分舍入，总额法第 2 年起有 1 年摊销比折旧多 0.01 元，当年净影响为 −0.01 元；这是舍入造成的，同年净额法折旧不为负，合计仍与净额法相同。",
    );
  });
});

/**
 * Fresh modules whose `governmentGrantClaims` counts its calls: the claims are decided once inside
 * each calculation, so the count is the number of calculations. The reset keeps a shard that
 * loaded the modules earlier from bypassing the counter.
 */
async function countingModules() {
  const claims = "../../src/contracts/government-grant-claims.ts";
  const calls = { count: 0 };
  vi.resetModules();
  vi.doMock(claims, async (original) => {
    const actual =
      await original<typeof import("../../src/contracts/government-grant-claims.ts")>();
    return {
      ...actual,
      governmentGrantClaims: (...args: Parameters<typeof actual.governmentGrantClaims>) => {
        calls.count += 1;
        return actual.governmentGrantClaims(...args);
      },
    };
  });
  const application = await import("../../src/application/index.ts");
  const { governmentGrantScope } = await import(
    "../../src/application/ai-interpret-scopes/government-grant.ts"
  );
  vi.doUnmock(claims);
  return { calls, application, governmentGrantScope };
}

describe("FA-26 interpret calculates once (D1173)", () => {
  const request = {
    company: "AI",
    month: "2026-01",
    scope: { kind: "governmentGrant", input: fa26.inputs },
    teaching: false,
    language: "zh",
  } as const;
  let modules: Awaited<ReturnType<typeof countingModules>>;
  beforeAll(async () => {
    modules = await countingModules();
  });

  it("accepts only validates, with no calculation, and rejects field issues", () => {
    const { calls, governmentGrantScope } = modules;
    calls.count = 0;
    const withInput = (input: unknown) => ({
      ...request,
      scope: { kind: "governmentGrant", input },
    });
    expect(governmentGrantScope.accepts(request as never)).toBe(true);
    expect(governmentGrantScope.accepts(withInput(errors.grantExceeds) as never)).toBe(false);
    expect(governmentGrantScope.accepts(withInput(errors.threePlaces) as never)).toBe(false);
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
