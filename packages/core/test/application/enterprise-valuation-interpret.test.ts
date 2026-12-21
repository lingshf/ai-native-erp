// FAMA-73 (D1299) AC 3, 4 and 5: the interpret scope's whitelist (exactly eight result figures and
// two claims, no status, F1–F3, w, g and ND only in the input), the whole-set rule n4 refused
// before the model is asked (200 with invalid, no model call), the request-scope wiring (registry
// right after `stockValuation`, server schema, request check), each claim value's words against
// the 三端措辞 table — what it says and what it never says, over every fixed case — and the
// teaching paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  type EnterpriseValuationInput,
  enterpriseValuationTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma32Contrasts as contrasts,
  ma32EnterpriseValuation as ma32,
  ma32FieldErrors,
  ma32RuleBreaks,
  withMa32,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  enterpriseValuationInstructions,
  enterpriseValuationScope,
} from "../../src/application/ai-interpret-scopes/enterprise-valuation.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/enterprise-valuation.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "enterpriseValuation", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  enterpriseValuationScope.read(undefined, request(input, language) as never);
const [n4] = ma32RuleBreaks as [(typeof ma32RuleBreaks)[number]];
const refused = { status: "invalid", issues: [{ path: [], code: "growth_not_below_wacc" }] };

/** Each value's phrase, per claim; a positive equity has no phrase of its own. */
const markers = {
  zh: {
    terminal: {
      dominant: "企业价值主要来自预测期以后",
      notDominant: "企业价值主要不是来自预测期以后",
    },
    equity: { nonPositive: "不大于零，按本页口径股权没有价值" },
  },
  en: {
    terminal: {
      dominant: "most of the value comes after them",
      notDominant: "most of the value does not come after them",
    },
    equity: { nonPositive: "at zero or below, the equity has no value" },
  },
} as const;
/** The 不说 list for every result (D1299). */
const never = {
  zh: /股票价值|股利|股权现金流量|市盈率|市净率|市销率|相对价值|多阶段|负增长|值得投资|应当收购|经营|不可靠/u,
  en: /share value|dividend|equity cash flow|price-earnings|price-to-book|price-to-sales|relative valuation|multi-stage|negative growth|worth investing|should acquire|unreliable/iu,
};

const cases = [
  ["sample", ma32.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, EnterpriseValuationInput][];

describe("MA-32 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language].terminal))
        expect(text.includes(words), words).toBe(value === claims.terminal);
      const nonPositive = markers[language].equity.nonPositive;
      expect(text.includes(nonPositive), nonPositive).toBe(claims.equity === "nonPositive");
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(enterpriseValuationTeaching("zh")).toEqual([
      "企业实体价值等于预测期各年实体现金流量和预测期末终值按加权平均资本成本折成的现值之和。",
      "预测期以后现金流量按固定比率永续增长且增长率低于资本成本时，终值等于第 3 年现金流量乘以一加增长率，再除以资本成本与增长率之差。",
      "股权价值等于企业实体价值减去净债务。",
    ]);
    expect(enterpriseValuationTeaching("en")).toEqual([
      "Entity value is the present value, at the weighted average cost of capital, of each forecast year's free cash flow plus the terminal value.",
      "When later cash flows grow at a constant rate below the cost of capital, the terminal value is the third year's cash flow times one plus the growth rate, divided by the cost of capital less the growth rate.",
      "Equity value is the entity value less net debt.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(enterpriseValuationTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-32 interpret scope (D1299)", () => {
  it("the context result is the nine-key whitelist, its claims exactly two keys", async () => {
    const context = await read(ma32.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "enterpriseValuation",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma32.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "presentValue1",
      "presentValue2",
      "presentValue3",
      "forecastPresentValue",
      "terminalValue",
      "terminalPresentValue",
      "entityValue",
      "equityValue",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["terminal", "equity"]);
    const { status: _, ...whitelisted } = ma32.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts the six keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => enterpriseValuationScope.accepts(request(input) as never);
    expect(accepts(ma32.inputs)).toBe(true);
    expect(accepts({ ...ma32.inputs, result: ma32.expected })).toBe(false);
    expect(accepts(withMa32({ fcf1: "" }))).toBe(false);
    expect(accepts({ ...ma32.inputs, wacc: 10 })).toBe(false);
    for (const { inputs } of ma32RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("n4: refused with growth_not_below_wacc, no claims", async () => {
    const context = await read(n4.inputs);
    expect(enterpriseValuationScope.refusal(context as never)).toEqual(refused.issues);
    expect(enterpriseValuationScope.claims(context as never)).toBe("");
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
    for (const { inputs } of ma32RuleBreaks) expect(await interpret(inputs)).toEqual(refused);
    expect(calls.count).toBe(0);
    expect(await interpret(ma32.inputs)).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });

  it("a calculated result is not refused; the claims instruction reads result.claims", async () => {
    const context = await read(contrasts.heavyDebt.inputs, "en");
    expect(enterpriseValuationScope.refusal(context as never)).toBeUndefined();
    const instruction = enterpriseValuationScope.claims(context as never);
    expect(instruction).toContain("present value of 12622.09 is above the 1725.01");
    expect(instruction).toContain(markers.en.terminal.dominant);
    expect(instruction).toContain("less net debt of 20000.00 gives an equity value of -5652.90");
    expect(instruction).toContain(markers.en.equity.nonPositive);
    expect(instruction).not.toContain(markers.en.terminal.notDominant);
    for (const sentence of enterpriseValuationTeaching("en"))
      expect(enterpriseValuationInstructions).toContain(sentence);
  });
});

describe("MA-32 request-scope wiring (D1299)", () => {
  it("the registry's enterpriseValuation entry is this scope, right after stockValuation", () => {
    expect(interpretScopes.enterpriseValuation).toBe(enterpriseValuationScope);
    expect(checkedInterpretRequest(request(ma32.inputs) as never)).toBe(enterpriseValuationScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("enterpriseValuation")).toBe(kinds.indexOf("stockValuation") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withMa32({ fcf1: "" }),
      { ...ma32.inputs, wacc: 10 },
      { ...ma32.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the six keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma32.inputs)).toBe(true);
    expect(parses(n4.inputs)).toBe(true);
    expect(parses({ ...ma32.inputs, result: ma32.expected })).toBe(false);
    for (const { inputs, issues } of ma32FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
