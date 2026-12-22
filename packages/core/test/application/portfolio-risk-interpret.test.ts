// FAMA-83 (D1322) AC 3, 4 and 5: the interpret scope's whitelist (exactly five keys: the four
// figures and the claim, no status, the six inputs only in `input`), no whole-set rule so nothing
// is refused (every fixed case asks the model once, a field issue never reaches it), the
// request-scope wiring (registry right after `fairValueMeasurement`, server schema, request check),
// the claims instruction carrying the method and claim sentences, each claim value's words against
// the 三端措辞 table — what it says and what it never says, over every fixed case — and the
// teaching paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  type PortfolioRiskInput,
  portfolioRiskTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma38Contrasts as contrasts,
  ma38FieldErrors,
  ma38PortfolioRisk as ma38,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import {
  portfolioRiskInstructions,
  portfolioRiskScope,
} from "../../src/application/ai-interpret-scopes/portfolio-risk.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/portfolio-risk.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "portfolioRisk", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  portfolioRiskScope.read(undefined, request(input, language) as never);

/** Each claim value's phrase. */
const markers = {
  zh: {
    noReduction: "这一组合没有分散风险",
    belowLowerAsset: "比单独持有任一种证券都小",
    belowWeightedAverage: "组合分散了一部分风险",
  },
  en: {
    noReduction: "the portfolio spreads no risk",
    belowLowerAsset: "varies less than either security alone",
    belowWeightedAverage: "spreads part of the risk",
  },
} as const;
/** The 不说 list for every result (D1322 三端措辞, this page's NEVER list). */
const never = {
  zh: /CAPM|β|贝塔|有效边界|有效集|资本市场线|最优组合|更好|买入|卖出|资本成本/iu,
  en: /CAPM|β|beta|efficient frontier|capital market line|optimal portfolio|better|buy|sell|cost of capital/iu,
};

const cases = [
  ["sample", ma38.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, PortfolioRiskInput][];

describe("MA-38 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own value's words, in Chinese and English", (_, input) => {
    const { diversification } = figuresOf(input).claims;
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(value === diversification);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(portfolioRiskTeaching("zh")).toEqual([
      "组合的预期报酬率是两种证券预期报酬率按投资比例的加权平均。",
      "两种证券都有风险、各投一部分时，组合标准差只在相关系数为 1 时等于两种证券标准差的加权平均，相关系数小于 1 时低于加权平均。",
      "相关系数越小，组合标准差越低；相关系数为 −1 时组合标准差可以降到 0。",
    ]);
    expect(portfolioRiskTeaching("en")).toEqual([
      "The portfolio's expected return is the average of the two, weighted by the shares invested.",
      "When both securities are risky and both are held, its standard deviation equals the weighted average of the two only when the correlation is 1, and is lower when the correlation is below 1.",
      "The lower the correlation, the lower the portfolio standard deviation; at −1 it can fall to 0.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(portfolioRiskTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-38 interpret scope (D1322)", () => {
  it("the context result is the five-key whitelist, its claims exactly one key", async () => {
    const context = await read(ma38.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "portfolioRisk",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma38.inputs);
    const { result } = context;
    expect(Object.keys(result)).toEqual([
      "weightB",
      "portfolioReturn",
      "portfolioStdDev",
      "weightedStdDev",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["diversification"]);
    const { status: _, ...whitelisted } = ma38.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma38.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the six keys without field issues only", () => {
    const accepts = (input: unknown) => portfolioRiskScope.accepts(request(input) as never);
    expect(accepts(ma38.inputs)).toBe(true);
    expect(accepts({ ...ma38.inputs, correlation: "-0" })).toBe(true);
    expect(accepts({ ...ma38.inputs, result: ma38.expected })).toBe(false);
    for (const { inputs } of ma38FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma38.inputs, correlation: 0.2 })).toBe(false);
  });

  it("nothing is refused: every fixed case asks the model once", async () => {
    expect("refusal" in portfolioRiskScope).toBe(false);
    const calls = { count: 0 };
    const port = {
      complete: async () => {
        calls.count += 1;
        return "answer";
      },
    };
    const interpret = (input: unknown) => {
      const sent = request(input);
      const reads = { context: () => readInterpretContext(undefined as never, sent as never) };
      return new AiInterpretService(reads, port as never).interpret(sent as never);
    };
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("the claims instruction has the method and claim sentences, never the forbidden words", async () => {
    const instructionOf = async (input: PortfolioRiskInput) =>
      portfolioRiskScope.claims((await read(input, "en")) as never);
    expect(await instructionOf(ma38.inputs)).toBe(
      "Claims allowed for this result: Portfolio return = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%; portfolio standard deviation = √(50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 0.20 × 12.00% × 20.00%) = 12.65%; weighted average standard deviation = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%. The 12.65% portfolio standard deviation is below the 16.00% weighted average but not below 12.00%, the lower of the two, so on this page's basis it spreads part of the risk.",
    );
    expect(await instructionOf(contrasts.perfect.inputs)).toContain(markers.en.noReduction);
    expect(await instructionOf(contrasts.opposite.inputs)).toContain(markers.en.belowLowerAsset);
    expect(await instructionOf(contrasts.w2.inputs)).toContain("× -1.00 ×");
    for (const [name, input] of cases)
      expect(await instructionOf(input), name).not.toMatch(never.en);
    for (const sentence of portfolioRiskTeaching("en"))
      expect(portfolioRiskInstructions).toContain(sentence);
  });
});

describe("MA-38 request-scope wiring (D1322)", () => {
  it("the registry's portfolioRisk entry is this scope, right after fairValueMeasurement", () => {
    expect(interpretScopes.portfolioRisk).toBe(portfolioRiskScope);
    expect(checkedInterpretRequest(request(ma38.inputs) as never)).toBe(portfolioRiskScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("portfolioRisk")).toBe(kinds.indexOf("fairValueMeasurement") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma38FieldErrors[0]?.inputs,
      { ...ma38.inputs, correlation: 0.2 },
      { ...ma38.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the six keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma38.inputs)).toBe(true);
    expect(parses({ ...ma38.inputs, result: ma38.expected })).toBe(false);
    const { correlation: _, ...missing } = ma38.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma38FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
