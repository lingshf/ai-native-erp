// FAMA-82 (D1321) AC 4 and 5: the interpret scope's whitelist (exactly seven result keys: the five
// amounts, the market used and the claims with only `basis`; no status; the seven inputs only in
// `input`), the whole-set rules d and e refused before the model is asked (200 with invalid, no
// model call), the request-scope wiring (registry right after `shortTermFinancing`, the strict
// seven-key server schema, request check), the claims instruction carrying the claim sentence
// word for word as the recompute output, each claim value's words against the 三端措辞 table —
// what it says and what it never says, over every fixed case — and the teaching paragraph's three
// sentences in Chinese and English.
import {
  AiInterpretService,
  calculateFairValueMeasurement as calculate,
  type FairValueMeasurementInput,
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
  fairValueMeasurementTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  fa40Contrasts as contrasts,
  fa40FairValueMeasurement as fa40,
  fa40FieldErrors,
  fa40RuleBreaks,
  withFa40,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  fairValueMeasurementInstructions,
  fairValueMeasurementScope,
} from "../../src/application/ai-interpret-scopes/fair-value-measurement.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "fairValueMeasurement", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  fairValueMeasurementScope.read(undefined, request(input, language) as never);
const refusedWith = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });

/** Each claim value's phrase. */
const markers = {
  zh: {
    principal: "也不低于市场",
    principalOverAdvantageous: "有主要市场时仍用主要市场",
    mostAdvantageous: "，不低于市场",
    mostAdvantageousNotHighest: "交易费用只用来选市场",
  },
  en: {
    principal: "is also not below market",
    principalOverAdvantageous: "but the principal market still applies",
    mostAdvantageous: ", not below market",
    mostAdvantageousNotHighest: "transaction costs only pick the market",
  },
} as const;
/** The 不说 list for every result (D1321 三端措辞, this page's NEVER list). */
const never = {
  zh: /层次|估值技术|市场法|收益法|成本法|最佳用途|负债|权益工具|利得|损失|应当在|应在.*出售|是不是主要市场/u,
  en: /hierarch|\blevel [123]\b|valuation technique|market approach|income approach|cost approach|best use|liabilit|own equity|day-one|\bgains?\b|\bloss(es)?\b|should (be )?sell|should be sold/iu,
};

const cases = [
  ["sample", fa40.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, FairValueMeasurementInput][];

/** A valid input's claim sentence, amounts as the result gives them. */
function claimText(language: Language, input: FairValueMeasurementInput) {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  const figures = fairValueMeasurementClaimFigures(result, input);
  return {
    basis: result.claims.basis,
    text: fairValueMeasurementClaimText(language, result.claims, figures),
  };
}

describe("FA-40 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own value's words, in Chinese and English", (_, input) => {
    for (const language of ["zh", "en"] as const) {
      const { basis, text } = claimText(language, input);
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(value === basis);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(fairValueMeasurementTeaching("zh")).toEqual([
      "公允价值是市场参与者在计量日发生的有序交易中，出售一项资产所能收到的价格。",
      "有主要市场（交易量和交易活跃程度最高的市场）时按主要市场的价格计量；没有主要市场时，按扣除交易费用和运输费用后能以最高金额出售资产的最有利市场的价格计量。",
      "交易费用只用来比较市场，不调整公允价值；运输费用要从价格中扣除。",
    ]);
    expect(fairValueMeasurementTeaching("en")).toEqual([
      "Fair value is the price received to sell an asset in an orderly transaction between market participants at the measurement date.",
      "It uses the principal market (the greatest volume and level of activity) or, without one, the most advantageous market: the one that nets the most after transaction and transport costs.",
      "Transaction costs only compare markets and do not adjust fair value; transport costs are deducted from the price.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(fairValueMeasurementTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("FA-40 interpret scope (D1321)", () => {
  it("the context result is the seven-key whitelist, its claims exactly one key", async () => {
    const context = await read(fa40.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "fairValueMeasurement",
      false,
      "en",
    ]);
    expect(context.input).toEqual(fa40.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "netA",
      "netB",
      "priceLessTransportA",
      "priceLessTransportB",
      "fairValue",
      "market",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["basis"]);
    const { status: _, ...whitelisted } = fa40.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(fa40.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the seven keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => fairValueMeasurementScope.accepts(request(input) as never);
    expect(accepts(fa40.inputs)).toBe(true);
    expect(accepts({ ...fa40.inputs, result: fa40.expected })).toBe(false);
    for (const { inputs } of fa40FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...fa40.inputs, priceA: 26 })).toBe(false);
    expect(accepts(withFa40({ principalMarket: "C" }))).toBe(false);
    for (const { inputs } of fa40RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it.each(fa40RuleBreaks.map(({ inputs, issues }) => [issues[0] ?? "", inputs] as const))(
    "%s: refused, no claims",
    async (code, inputs) => {
      const context = await read(inputs);
      expect(context.result).toEqual(refusedWith(code));
      expect(fairValueMeasurementScope.refusal(context as never)).toEqual([{ path: [], code }]);
      expect(fairValueMeasurementScope.claims(context as never)).toBe("");
    },
  );

  it("d and e are answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs, issues } of fa40RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusedWith(issues[0] ?? ""));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentence", async () => {
    const instructionOf = async (input: FairValueMeasurementInput) => {
      const context = await read(input, "en");
      expect(fairValueMeasurementScope.refusal(context as never)).toBeUndefined();
      return fairValueMeasurementScope.claims(context as never);
    };
    expect(await instructionOf(fa40.inputs)).toBe(
      "Claims allowed for this result: With no principal market, market B is the most advantageous: its 22.00 net after transaction and transport costs beats market A's 21.00. Fair value is its 25.00 price less 2.00 transport, 23.00, below market A's 24.00: transaction costs only pick the market and are not part of fair value.",
    );
    expect(await instructionOf(contrasts.principalA.inputs)).toBe(
      "Claims allowed for this result: Market A is the principal market, so fair value is its 26.00 price less 2.00 transport, 24.00; market B's 22.00 net beats its 21.00, but the principal market still applies.",
    );
    expect(await instructionOf(contrasts.w2.inputs)).toContain("its 999999999.98 price");
    for (const sentence of fairValueMeasurementTeaching("en"))
      expect(fairValueMeasurementInstructions).toContain(sentence);
  });
});

describe("FA-40 request-scope wiring (D1321)", () => {
  it("the registry's fairValueMeasurement entry is this scope, right after shortTermFinancing", () => {
    expect(interpretScopes.fairValueMeasurement).toBe(fairValueMeasurementScope);
    expect(checkedInterpretRequest(request(fa40.inputs) as never)).toBe(fairValueMeasurementScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("fairValueMeasurement")).toBe(kinds.indexOf("shortTermFinancing") + 1);
  });

  it("the request check refuses a field issue, a number, an unknown market or an extra key", () => {
    for (const input of [
      fa40FieldErrors[0]?.inputs,
      { ...fa40.inputs, priceB: 25 },
      withFa40({ principalMarket: "C" }),
      { ...fa40.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes exactly the seven keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa40.inputs)).toBe(true);
    for (const { inputs } of fa40RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...fa40.inputs, result: fa40.expected })).toBe(false);
    expect(parses({ ...fa40.inputs, note: "" })).toBe(false);
    const { transportCostB: _, ...missing } = fa40.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of fa40FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
