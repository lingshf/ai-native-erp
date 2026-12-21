// FAMA-76 (D1310) AC 4 and 5: the interpret scope's whitelist (exactly eight result figures and
// two claims, no status, the nine inputs only in `input`), no whole-set rule (every valid input
// asks the model once, nothing is refused), the request-scope wiring (registry right after
// `enterpriseValuation`, server schema, request check), each claim value's words against the
// 三端措辞 table — what it says and what it never says, over every fixed case — and the teaching
// paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  type ProductPricingInput,
  productPricingTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma33Contrasts as contrasts,
  ma33FieldErrors,
  ma33ProductPricing as ma33,
  withMa33,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  productPricingInstructions,
  productPricingScope,
} from "../../src/application/ai-interpret-scopes/product-pricing.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/product-pricing.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "productPricing", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  productPricingScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    gap: {
      aboveTarget: "才能达到目标利润",
      withinTarget: "按目标价格能达到目标利润",
    },
    fullPrice: {
      aboveMarket: /完全成本加成价格 [\d,.]+ 高于目标价格/u,
      notAboveMarket: /完全成本加成价格 [\d,.]+ 不高于目标价格/u,
    },
  },
  en: {
    gap: {
      aboveTarget: "to reach the target profit",
      withinTarget: "so the target price earns the target profit",
    },
    fullPrice: {
      aboveMarket: /full-cost-plus price of [\d,.]+ is above the target price/u,
      notAboveMarket: /full-cost-plus price of [\d,.]+ is not above the target price/u,
    },
  },
} as const;
/** The 不说 list for every result (D1310). */
const never = {
  zh: /内部转移价格|转移价格|应当定价|应当降价|应当停产|接受订单|停产|需求弹性|竞争对手|价格歧视|经营好坏|卖不出去/u,
  en: /transfer price|should be priced|should cut|should drop|discontinue|accept the order|elasticity|competitor|price discrimination|cannot sell|won't sell/iu,
};

const cases = [
  ["sample", ma33.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, ProductPricingInput][];

describe("MA-33 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language].gap))
        expect(text.includes(words), words).toBe(value === claims.gap);
      for (const [value, words] of Object.entries(markers[language].fullPrice))
        expect(words.test(text), String(words)).toBe(value === claims.fullPrice);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(productPricingTeaching("zh")).toEqual([
      "完全成本加成法以单位制造成本为基数加成定价，加成要弥补销售和管理费用并提供利润。",
      "变动成本加成法以单位变动成本为基数加成定价，加成要弥补全部固定成本并提供利润。",
      "目标成本法从市场可接受的目标价格出发，减去目标利润得到目标成本，单位成本高于目标成本的部分就是要降低的成本。",
    ]);
    expect(productPricingTeaching("en")).toEqual([
      "Full-cost-plus pricing adds a markup to unit manufacturing cost; the markup must cover selling and administrative costs and give a profit.",
      "Variable-cost-plus pricing adds a markup to unit variable cost; the markup must cover all fixed costs and give a profit.",
      "Target costing starts from the price the market will accept and deducts the target profit to get the target cost; any unit cost above it must be cut.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(productPricingTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-33 interpret scope (D1310)", () => {
  it("the context result is the nine-key whitelist, its claims exactly two keys", async () => {
    const context = await read(ma33.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "productPricing",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma33.inputs);
    const { result } = context;
    expect(Object.keys(result)).toEqual([
      "unitVariableCost",
      "unitFixedOverhead",
      "unitManufacturingCost",
      "fullCostPlusPrice",
      "variableCostPlusPrice",
      "unitTargetProfit",
      "targetCost",
      "costGap",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["gap", "fullPrice"]);
    const { status: _, ...whitelisted } = ma33.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma33.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the nine keys without field issues; a sent result, a number or a gap is refused", () => {
    const accepts = (input: unknown) => productPricingScope.accepts(request(input) as never);
    expect(accepts(ma33.inputs)).toBe(true);
    expect(accepts({ ...ma33.inputs, result: ma33.expected })).toBe(false);
    expect(accepts(withMa33({ targetPrice: "" }))).toBe(false);
    expect(accepts({ ...ma33.inputs, quantity: 10000 })).toBe(false);
    for (const { inputs } of Object.values(contrasts)) expect(accepts(inputs)).toBe(true);
  });

  it("no whole-set rule: every contrast asks the model once, nothing is refused", async () => {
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
    expect("refusal" in productPricingScope).toBe(false);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("the claims instruction reads result.claims, with TP as the page echoes it", async () => {
    const context = await read(contrasts.lowerFullMarkup.inputs, "en");
    const instruction = productPricingScope.claims(context as never);
    expect(instruction).toBe(
      "Claims allowed for this result: The unit manufacturing cost of 140.00 is above the target cost of 131.25, so it must fall by 8.75 to reach the target profit. The full-cost-plus price of 168.00 is not above the target price of 175.00. Unit variable cost 100.00; variable-cost-plus price 170.00.",
    );
    const e = await read(contrasts.noFixedOverhead.inputs, "en");
    expect(productPricingScope.claims(e as never)).toContain(
      "The unit manufacturing cost of 100.00 is not above the target cost of 131.25, so the target price earns the target profit.",
    );
    for (const sentence of productPricingTeaching("en"))
      expect(productPricingInstructions).toContain(sentence);
  });
});

describe("MA-33 request-scope wiring (D1310)", () => {
  it("the registry's productPricing entry is this scope, right after enterpriseValuation", () => {
    expect(interpretScopes.productPricing).toBe(productPricingScope);
    expect(checkedInterpretRequest(request(ma33.inputs) as never)).toBe(productPricingScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("productPricing")).toBe(kinds.indexOf("enterpriseValuation") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withMa33({ targetPrice: "" }),
      { ...ma33.inputs, quantity: 10000 },
      { ...ma33.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the nine keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma33.inputs)).toBe(true);
    expect(parses({ ...ma33.inputs, result: ma33.expected })).toBe(false);
    const { targetMargin: _, ...missing } = ma33.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma33FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
