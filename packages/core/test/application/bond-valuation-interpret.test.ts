// FAMA-71 (D1285) AC 3, 4 and 5: the interpret scope's whitelist (exactly five result figures and
// two claims, no status, M, c, r, n and P only in the input), nothing refused, the request-scope
// wiring (registry, server schema, request check), each claim value's words against the 三端措辞
// table — what it says and what it never says, over every fixed case — and the teaching
// paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  type BondValuationInput,
  bondValuationTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma30BondValuation as ma30,
  ma30Contrasts as contrasts,
  ma30FieldErrors,
  withMa30,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  bondValuationInstructions,
  bondValuationScope,
} from "../../src/application/ai-interpret-scopes/bond-valuation.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/bond-valuation.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "bondValuation", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  bondValuationScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    pricing: { premium: "按溢价估值", par: "按平价估值", discount: "按折价估值" },
    decision: { worth: "口径值得购买", notWorth: "口径不值得购买", equal: "买与不买无差别" },
  },
  en: {
    pricing: { premium: "at a premium", par: "valued at par", discount: "at a discount" },
    decision: { worth: "is worth buying", notWorth: "is not worth buying", equal: "no difference" },
  },
} as const;
/** The 不说 list for every result (D1285). */
const never = {
  zh: /到期收益率|半年付息|一次还本付息|股票|利率风险|久期|信用评级|交易费用|税收|折价所以|溢价所以/u,
  en: /yield to maturity|half-year|semi-annual|stock|interest rate risk|duration|credit rating|transaction cost|tax/iu,
};

const cases = [
  ["sample", ma30.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, BondValuationInput][];

describe("MA-30 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language].pricing))
        expect(text.includes(words), words).toBe(value === claims.pricing);
      for (const [value, words] of Object.entries(markers[language].decision))
        expect(text.includes(words), words).toBe(value === claims.decision);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(bondValuationTeaching("zh")).toEqual([
      "债券价值等于未来各年利息和到期本金按折现率折成的现值之和。",
      "票面利率高于折现率时，债券价值高于面值（溢价）；两者相等时等于面值（平价）；票面利率较低时低于面值（折价）。",
      "债券价值高于市场价格时值得购买，低于市场价格时不值得购买。",
    ]);
    expect(bondValuationTeaching("en")).toEqual([
      "A bond's value is the present value, at the discount rate, of its yearly interest and of the principal repaid at maturity.",
      "A coupon rate above the discount rate puts the value above face value (a premium); equal rates give par; a lower coupon rate gives a discount.",
      "The bond is worth buying when its value is above the market price, and not when it is below.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(bondValuationTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-30 interpret scope (D1285)", () => {
  it("the context result is the six-key whitelist, its claims exactly two keys", async () => {
    const context = await read(ma30.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(ma30.inputs);
    const { result } = context;
    expect(Object.keys(result)).toEqual([
      "annualInterest",
      "interestPresentValue",
      "principalPresentValue",
      "bondValue",
      "valueLessPrice",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["pricing", "decision"]);
    const { status: _, ...whitelisted } = ma30.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts exactly the five keys without field issues", () => {
    const accepts = (input: unknown) => bondValuationScope.accepts(request(input) as never);
    expect(accepts(ma30.inputs)).toBe(true);
    expect(accepts({ ...ma30.inputs, result: ma30.expected })).toBe(false);
    expect(accepts(withMa30({ faceValue: "" }))).toBe(false);
    expect(accepts({ ...ma30.inputs, years: 5 })).toBe(false);
  });

  it("nothing is refused: the sample asks the model once", async () => {
    expect("refusal" in bondValuationScope).toBe(false);
    const calls = { count: 0 };
    const port = {
      complete: async () => {
        calls.count += 1;
        return "answer";
      },
    };
    const sent = request(ma30.inputs);
    const reads = { context: () => readInterpretContext(undefined as never, sent as never) };
    const answer = await new AiInterpretService(reads, port as never).interpret(sent as never);
    expect(answer).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });

  it("the claims instruction reads result.claims with M and P normalised", async () => {
    const instruction = bondValuationScope.claims(
      (await read(contrasts.premium.inputs, "en")) as never,
    );
    expect(instruction).toContain("The bond's value of 1084.25 is above its face value of 1000.00");
    expect(instruction).toContain("The value is 15.75 below the market price of 1100.00");
    expect(instruction).not.toContain(markers.en.decision.worth);
    for (const sentence of bondValuationTeaching("en"))
      expect(bondValuationInstructions).toContain(sentence);
  });
});

describe("MA-30 request-scope wiring (D1285)", () => {
  it("the registry's bondValuation entry is this scope", () => {
    expect(interpretScopes.bondValuation).toBe(bondValuationScope);
    expect(checkedInterpretRequest(request(ma30.inputs) as never)).toBe(bondValuationScope);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withMa30({ faceValue: "" }),
      { ...ma30.inputs, years: 5 },
      { ...ma30.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the five keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma30.inputs)).toBe(true);
    expect(parses({ ...ma30.inputs, result: ma30.expected })).toBe(false);
    for (const { inputs, issues } of ma30FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
