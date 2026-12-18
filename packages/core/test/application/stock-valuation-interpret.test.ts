// FAMA-72 (D1290) AC 3, 4 and 5: the interpret scope's whitelist (exactly three result figures and
// two claims, no status, D0, g, rs and P only in the input), the whole-set rule n4 refused before
// the model is asked (200 with invalid, no model call), the request-scope wiring (registry, server
// schema, request check), each claim value's words against the 三端措辞 table — what it says and
// what it never says, over every fixed case — and the teaching paragraph's three sentences in
// Chinese and English.
import {
  AiInterpretService,
  readInterpretContext,
  type StockValuationInput,
  stockValuationTeaching,
} from "@erp/core/application";
import {
  ma31Contrasts as contrasts,
  ma31FieldErrors,
  ma31RuleBreaks,
  ma31StockValuation as ma31,
  withMa31,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import {
  stockValuationInstructions,
  stockValuationScope,
} from "../../src/application/ai-interpret-scopes/stock-valuation.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/stock-valuation.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "stockValuation", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  stockValuationScope.read(undefined, request(input, language) as never);
const [n4] = ma31RuleBreaks as [(typeof ma31RuleBreaks)[number]];

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    growth: { zero: "按零增长模型", constant: "按固定增长模型" },
    decision: { worth: "口径值得购买", notWorth: "口径不值得购买", equal: "买与不买无差别" },
  },
  en: {
    growth: { zero: "zero-growth model", constant: "constant-growth model" },
    decision: { worth: "is worth buying", notWorth: "is not worth buying", equal: "no difference" },
  },
} as const;
/** The 不说 list for every result (D1290). */
const never = {
  zh: /债券|两阶段|非固定增长|负增长|预期报酬率|期望报酬率|内部收益率|优先股|市盈率|增长率高|交易费用|税收/u,
  en: /bond|two-stage|non-constant|negative growth|expected return|internal rate|preferred|price-earnings|transaction cost|tax/iu,
};

const cases = [
  ["sample", ma31.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, StockValuationInput][];

describe("MA-31 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language].growth))
        expect(text.includes(words), words).toBe(value === claims.growth);
      for (const [value, words] of Object.entries(markers[language].decision))
        expect(text.includes(words), words).toBe(value === claims.decision);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(stockValuationTeaching("zh")).toEqual([
      "股票价值等于未来各年股利按必要报酬率折成的现值之和。",
      "股利每年按固定比率增长且增长率低于必要报酬率时，股票价值等于下一年股利除以两者之差；增长率为零时，等于每年股利除以必要报酬率。",
      "股票价值高于市场价格时值得购买，低于市场价格时不值得购买。",
    ]);
    expect(stockValuationTeaching("en")).toEqual([
      "A share's value is the present value, at the required return, of all its future dividends.",
      "When dividends grow at a constant rate below the required return, the value is next year's dividend divided by the difference; with zero growth it is the yearly dividend divided by the required return.",
      "The share is worth buying when its value is above the market price, and not when it is below.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(stockValuationTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-31 interpret scope (D1290)", () => {
  it("the context result is the four-key whitelist, its claims exactly two keys", async () => {
    const context = await read(ma31.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(ma31.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual(["nextDividend", "shareValue", "valueLessPrice", "claims"]);
    expect(Object.keys(result.claims)).toEqual(["growth", "decision"]);
    const { status: _, ...whitelisted } = ma31.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts the four keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => stockValuationScope.accepts(request(input) as never);
    expect(accepts(ma31.inputs)).toBe(true);
    expect(accepts({ ...ma31.inputs, result: ma31.expected })).toBe(false);
    expect(accepts(withMa31({ dividend: "" }))).toBe(false);
    expect(accepts({ ...ma31.inputs, price: 40 })).toBe(false);
    expect(accepts(n4.inputs)).toBe(true);
  });

  it("n4: refused with growth_not_below_return, no claims", async () => {
    const context = await read(n4.inputs);
    expect(stockValuationScope.refusal(context as never)).toEqual([
      { path: [], code: "growth_not_below_return" },
    ]);
    expect(stockValuationScope.claims(context as never)).toBe("");
  });

  it("n4 is answered invalid without asking the model; the sample asks it once", async () => {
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
    expect(await interpret(n4.inputs)).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "growth_not_below_return" }],
    });
    expect(calls.count).toBe(0);
    expect(await interpret(ma31.inputs)).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });

  it("a calculated result is not refused; the claims instruction reads result.claims", async () => {
    const context = await read(contrasts.higherReturn.inputs, "en");
    expect(stockValuationScope.refusal(context as never)).toBeUndefined();
    const instruction = stockValuationScope.claims(context as never);
    expect(instruction).toContain("Dividends grow at 5.00% a year");
    expect(instruction).toContain("value of 30.00");
    expect(instruction).toContain("required return of 12.00%");
    expect(instruction).toContain("The value is 10.00 below the market price of 40.00");
    expect(instruction).not.toContain(markers.en.decision.worth);
    for (const sentence of stockValuationTeaching("en"))
      expect(stockValuationInstructions).toContain(sentence);
  });
});

describe("MA-31 request-scope wiring (D1290)", () => {
  it("the registry's stockValuation entry is this scope", () => {
    expect(interpretScopes.stockValuation).toBe(stockValuationScope);
    expect(checkedInterpretRequest(request(ma31.inputs) as never)).toBe(stockValuationScope);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withMa31({ dividend: "" }),
      { ...ma31.inputs, price: 40 },
      { ...ma31.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the four keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma31.inputs)).toBe(true);
    expect(parses(n4.inputs)).toBe(true);
    expect(parses({ ...ma31.inputs, result: ma31.expected })).toBe(false);
    for (const { inputs, issues } of ma31FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
