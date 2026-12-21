// FAMA-78 (D1312) AC 4 and 5: the interpret scope's whitelist (exactly twelve keys: eleven result
// figures and the two claims, no status, the five inputs only in `input`), the whole-set rule x
// refused before the model is asked (200 with invalid, no model call), the request-scope wiring
// (registry right after `leaseOrBuy`, server schema, request check), the claims instruction
// carrying the claim and detail sentences, each claim value's words against the 三端措辞 table —
// what it says and what it never says, over every fixed case — and the teaching paragraph's three
// sentences in Chinese and English.
import {
  AiInterpretService,
  type OptionValuationInput,
  optionValuationTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma35Contrasts as contrasts,
  ma35FieldErrors,
  ma35OptionValuation as ma35,
  ma35RuleBreaks,
  withMa35,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import {
  optionValuationInstructions,
  optionValuationScope,
} from "../../src/application/ai-interpret-scopes/option-valuation.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/option-valuation.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "optionValuation", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  optionValuationScope.read(undefined, request(input, language) as never);
const [x] = ma35RuleBreaks as [(typeof ma35RuleBreaks)[number]];
const refused = { status: "invalid", issues: [{ path: [], code: "rate_not_below_up_move" }] };

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    moneyness: { inTheMoney: "看涨期权处于实值", notInTheMoney: "看涨期权不处于实值" },
    timeValue: { hasTimeValue: "高于内在价值，时间价值", noTimeValue: "没有时间价值" },
  },
  en: {
    moneyness: {
      inTheMoney: "so the call is in the money",
      notInTheMoney: "so the call is not in the money",
    },
    timeValue: {
      hasTimeValue: "above its intrinsic value; time value is",
      noTimeValue: "so it has no time value",
    },
  },
} as const;
/** The 不说 list for every result (D1312 三端措辞). */
const never = {
  zh: /布莱克|斯科尔斯|多期|美式期权|提前行权|股利|实物期权|应当买入|应当卖出|应当行权|隐含波动率|股份支付|会计处理/u,
  en: /black|scholes|multi-period|american|early exercise|dividend|real option|should buy|should sell|should exercise|implied volatility|share-based|accounting/iu,
};

const cases = [
  ["sample", ma35.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, OptionValuationInput][];

describe("MA-35 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [claim, phrases] of Object.entries(markers[language]))
        for (const [value, words] of Object.entries(phrases))
          expect(text.includes(words), words).toBe(value === claims[claim as keyof typeof claims]);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(optionValuationTeaching("zh")).toEqual([
      "复制原理：买入 H 股股票并借入 B，组合到期价值与期权相同，期权价值 = H × 股价 − 借款，H = 期权价值差 ÷ 股价差。",
      "风险中性原理：上行概率 p =（无风险利率 + 下行幅度）÷（上行幅度 + 下行幅度），到期价值的期望值按无风险利率折现，与复制原理结果相同。",
      "看跌期权价值由平价关系得到：看跌 = 看涨 − 股价 + 执行价格现值；期权价值 = 内在价值 + 时间价值。",
    ]);
    expect(optionValuationTeaching("en")).toEqual([
      "Replication: buy H shares and borrow B so the portfolio pays what the option pays; option value = H × price − borrowing, with H = payoff spread ÷ price spread.",
      "Risk neutrality: the up probability is p = (risk-free rate + down move) ÷ (up move + down move); discounting the expected payoff at the risk-free rate gives the same value.",
      "Put-call parity gives the put: put = call − stock price + PV of strike; option value = intrinsic value + time value.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(optionValuationTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-35 interpret scope (D1312)", () => {
  it("the context result is the twelve-key whitelist, its claims exactly two keys", async () => {
    const context = await read(ma35.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "optionValuation",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma35.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "upPrice",
      "downPrice",
      "upPayoff",
      "downPayoff",
      "hedgeRatio",
      "borrowing",
      "callValue",
      "upProbability",
      "putValue",
      "intrinsicValue",
      "timeValue",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["moneyness", "timeValue"]);
    const { status: _, ...whitelisted } = ma35.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma35.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the five keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => optionValuationScope.accepts(request(input) as never);
    expect(accepts(ma35.inputs)).toBe(true);
    expect(accepts({ ...ma35.inputs, result: ma35.expected })).toBe(false);
    expect(accepts(withMa35({ strikePrice: "" }))).toBe(false);
    expect(accepts({ ...ma35.inputs, stockPrice: 60 })).toBe(false);
    for (const { inputs } of ma35RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("x: refused with rate_not_below_up_move, no claims", async () => {
    const context = await read(x.inputs);
    expect(context.result).toEqual(refused);
    expect(optionValuationScope.refusal(context as never)).toEqual(refused.issues);
    expect(optionValuationScope.claims(context as never)).toBe("");
  });

  it("x is answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs } of ma35RuleBreaks) expect(await interpret(inputs)).toEqual(refused);
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: OptionValuationInput) => {
      const context = await read(input, "en");
      expect(optionValuationScope.refusal(context as never)).toBeUndefined();
      return optionValuationScope.claims(context as never);
    };
    expect(await instructionOf(ma35.inputs)).toBe(
      "Claims allowed for this result: The stock price 60.00 is not above the strike 62.00, so the call is not in the money; intrinsic value is 0.00. The call is worth 6.45, above its intrinsic value; time value is 6.45. Up price 75.00, down price 48.00; call payoffs 13.00 / 0.00; hedge ratio 0.4815, borrowing 22.44; risk-neutral up probability 0.5111; put value 6.65.",
    );
    const b = await instructionOf(contrasts.noTimeValue.inputs);
    expect(b).toContain(markers.en.moneyness.inTheMoney);
    expect(b).toContain(markers.en.timeValue.noTimeValue);
    expect(await instructionOf(contrasts.w2.inputs)).toContain(
      "Up price 109999999.89, down price 1000.00; call payoffs 99999999.90 / 0.00;",
    );
    for (const sentence of optionValuationTeaching("en"))
      expect(optionValuationInstructions).toContain(sentence);
  });
});

describe("MA-35 request-scope wiring (D1312)", () => {
  it("the registry's optionValuation entry is this scope, right after leaseOrBuy", () => {
    expect(interpretScopes.optionValuation).toBe(optionValuationScope);
    expect(checkedInterpretRequest(request(ma35.inputs) as never)).toBe(optionValuationScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("optionValuation")).toBe(kinds.indexOf("leaseOrBuy") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withMa35({ strikePrice: "" }),
      { ...ma35.inputs, stockPrice: 60 },
      { ...ma35.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the five keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma35.inputs)).toBe(true);
    expect(parses(x.inputs)).toBe(true);
    expect(parses({ ...ma35.inputs, result: ma35.expected })).toBe(false);
    const { riskFreeRate: _, ...missing } = ma35.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma35FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
