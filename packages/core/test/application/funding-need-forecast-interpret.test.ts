// FAMA-70 (D1278) AC 4 and 5: the interpret scope's whitelist (exactly six result figures and three
// claims, no status, F only in the input), the whole-set rule n4 refused before the model is
// asked (200 with invalid, no model call), the request-scope wiring (registry, server schema,
// request check), each claim value's words against the 三端措辞 table — what it says and what it
// never says, over every fixed case — and the teaching paragraph's three sentences in Chinese and
// English.
import {
  AiInterpretService,
  type FundingNeedForecastInput,
  fundingNeedForecastTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma29Contrasts as contrasts,
  ma29FundingNeedForecast as ma29,
  ma29RuleBreaks,
  withMa29,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  fundingNeedForecastInstructions,
  fundingNeedForecastScope,
} from "../../src/application/ai-interpret-scopes/funding-need-forecast.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/funding-need-forecast.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "fundingNeedForecast", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  fundingNeedForecastScope.read(undefined, request(input, language) as never);
const [n4] = ma29RuleBreaks;
if (!n4) throw new Error("n4 missing");

/** Each value's phrase, per claim; financing's by offsets too (D1288). */
const markers = {
  zh: {
    sales: { increase: "比基期增加", decrease: "比基期减少", unchanged: "与基期相同" },
    financing: {
      need: { present: "还需外部融资", absent: "全部需外部融资" },
      surplus: { present: "后，资金剩余", absent: /融资总需求为 [^，]+，资金剩余/u },
      none: { present: "恰好由", absent: /融资总需求为 [^，]+，外部融资额/u },
    },
    reason: "经营负债减少得更多",
  },
  en: {
    sales: {
      increase: "Forecast sales rise by",
      decrease: "Forecast sales fall by",
      unchanged: "Forecast sales equal base sales",
    },
    financing: {
      need: { present: "must be raised externally", absent: "must all be raised externally" },
      surplus: { present: "), leaves a surplus of", absent: /need of \S+ leaves a surplus of/u },
      none: { present: "exactly cover", absent: "The total financing need is" },
    },
    reason: "Spontaneous liabilities fall more",
  },
} as const;
const says = (text: string, words: string | RegExp) =>
  typeof words === "string" ? text.includes(words) : words.test(text);
/** The 不说 list for every result (D1278). */
const never = {
  zh: /外部融资销售增长比|可持续增长|内含增长|借款|发行股票|发股|资本结构|股利政策|金融负债/u,
  en: /sales growth ratio|sustainable growth|internal growth|borrow|issue shares|new shares|capital structure|dividend policy|financial liabilities/iu,
};

const cases = [
  ["sample", ma29.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, FundingNeedForecastInput][];

describe("MA-29 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language].sales))
        expect(text.includes(words), words).toBe(value === claims.sales);
      for (const [value, byOffsets] of Object.entries(markers[language].financing))
        for (const [offsets, words] of Object.entries(byOffsets))
          expect(says(text, words), String(words)).toBe(
            value === claims.financing && offsets === claims.offsets,
          );
      const reasoned = claims.sales === "decrease" && claims.financing === "need";
      expect(text.includes(markers[language].reason)).toBe(reasoned);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(fundingNeedForecastTeaching("zh")).toEqual([
      "销售百分比法假设经营资产和经营负债与销售收入保持稳定的百分比，融资总需求等于净经营资产的增加。",
      "融资总需求先由可动用的金融资产和留存收益增加满足，不足部分才需要外部融资。",
      "留存收益增加等于预计销售收入乘以预计销售净利率，再乘以（1 − 股利支付率）。",
    ]);
    expect(fundingNeedForecastTeaching("en")).toEqual([
      "Percentage of sales: operating assets and spontaneous liabilities keep a stable share of sales, and the total financing need is the rise in net operating assets.",
      "Available financial assets and the increase in retained earnings meet it first; only the rest is raised externally.",
      "Retained earnings rise by forecast sales × net profit margin × (1 − payout ratio).",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(fundingNeedForecastTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-29 interpret scope (D1278)", () => {
  it("the context result is the seven-key whitelist, its claims exactly three keys", async () => {
    const context = await read(ma29.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(ma29.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "salesChange",
      "operatingAssetIncrease",
      "operatingLiabilityIncrease",
      "totalFinancingNeed",
      "retainedEarningsIncrease",
      "externalFinancing",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["sales", "financing", "offsets"]);
    const { status: _, ...whitelisted } = ma29.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts the seven keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => fundingNeedForecastScope.accepts(request(input) as never);
    expect(accepts(ma29.inputs)).toBe(true);
    expect(accepts({ ...ma29.inputs, result: ma29.expected })).toBe(false);
    expect(accepts(withMa29({ baseSales: "" }))).toBe(false);
    expect(accepts({ ...ma29.inputs, baseSales: 10000000 })).toBe(false);
    expect(accepts(n4.inputs)).toBe(true);
  });

  it("n4: refused with growth_too_large, no claims", async () => {
    const context = await read(n4.inputs);
    expect(fundingNeedForecastScope.refusal(context as never)).toEqual([
      { path: [], code: "growth_too_large" },
    ]);
    expect(fundingNeedForecastScope.claims(context as never)).toBe("");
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
      issues: [{ path: [], code: "growth_too_large" }],
    });
    expect(calls.count).toBe(0);
    expect(await interpret(ma29.inputs)).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });

  it("a calculated result is not refused; the claims instruction reads result.claims", async () => {
    const context = await read(contrasts.decline.inputs, "en");
    expect(fundingNeedForecastScope.refusal(context as never)).toBeUndefined();
    const instruction = fundingNeedForecastScope.claims(context as never);
    expect(instruction).toContain("Forecast sales fall by 1000000.00;");
    expect(instruction).toContain("The total financing need of -400000.00, less");
    expect(instruction).toContain("(100000.00)");
    expect(instruction).toContain("leaves a surplus of 770000.00");
    expect(instruction).not.toContain(markers.en.financing.need.present);
    const exact = fundingNeedForecastScope.claims((await read(contrasts.exact.inputs)) as never);
    expect(exact).toContain("(440000.00)");
    expect(exact).toContain(markers.en.financing.none.present);
    for (const sentence of fundingNeedForecastTeaching("en"))
      expect(fundingNeedForecastInstructions).toContain(sentence);
  });
});

describe("MA-29 request-scope wiring (D1278)", () => {
  it("the registry's fundingNeedForecast entry is this scope", () => {
    expect(interpretScopes.fundingNeedForecast).toBe(fundingNeedForecastScope);
    expect(checkedInterpretRequest(request(ma29.inputs) as never)).toBe(fundingNeedForecastScope);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withMa29({ baseSales: "" }),
      { ...ma29.inputs, payoutRatio: 40 },
      { ...ma29.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the seven keys and n4, refusing a result or a field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma29.inputs)).toBe(true);
    expect(parses(n4.inputs)).toBe(true);
    expect(parses({ ...ma29.inputs, result: ma29.expected })).toBe(false);
    expect(parses(withMa29({ payoutRatio: "1.001" }))).toBe(false);
    expect(parses(withMa29({ operatingAssets: "6000000.001" }))).toBe(false);
  });
});
