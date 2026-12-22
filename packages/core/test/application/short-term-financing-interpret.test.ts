// FAMA-81 (D1319) AC 4 and 5: the interpret scope's whitelist (exactly four keys: the three
// figures and the claim, no status, the five inputs only in `input`), the whole-set rule e refused
// before the model is asked (200 with invalid, no model call), the request-scope wiring (registry
// right after `sustainableGrowth`, server schema, request check), the claims instruction carrying
// the method and claim sentences, each claim value's words against the 三端措辞 table — what it
// says and what it never says, over every fixed case — and the teaching paragraph's three
// sentences in Chinese and English.
import {
  AiInterpretService,
  readInterpretContext,
  type ShortTermFinancingInput,
  shortTermFinancingTeaching,
} from "@erp/core/application";
import {
  ma37Contrasts as contrasts,
  ma37FieldErrors,
  ma37RuleBreaks,
  ma37ShortTermFinancing as ma37,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import {
  shortTermFinancingInstructions,
  shortTermFinancingScope,
} from "../../src/application/ai-interpret-scopes/short-term-financing.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/short-term-financing.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "shortTermFinancing", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  shortTermFinancingScope.read(undefined, request(input, language) as never);
const [e] = ma37RuleBreaks as [(typeof ma37RuleBreaks)[number]];
const refused = { status: "invalid", issues: [{ path: [], code: "credit_not_after_discount" }] };

/** Each claim value's phrase. */
const markers = {
  zh: {
    borrowToTakeDiscount: "应借入短期借款",
    forgoDiscount: "应放弃折扣",
    indifferent: "两种做法成本相同",
  },
  en: {
    borrowToTakeDiscount: "should borrow and pay within the discount period",
    forgoDiscount: "should forgo the discount",
    indifferent: "both choices cost the same",
  },
} as const;
/** The 不说 list for every result (D1319 三端措辞, this page's NEVER list). */
const never = {
  zh: /贴现法|加息法|周转信贷|承诺费|借多少|何时还款|最优|更好|应收账款机会成本|坏账|收账费用|最佳现金持有量/u,
  en: /discount method|discounted interest|add-on|revolving|commitment fee|how much to borrow|when to repay|optimal|\bbest\b|\bbetter\b|receivables|bad debts?|collection costs?|cash balance/iu,
};

const cases = [
  ["sample", ma37.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, ShortTermFinancingInput][];

describe("MA-37 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own value's words, in Chinese and English", (_, input) => {
    const { financing } = figuresOf(input).claims;
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(value === financing);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(shortTermFinancingTeaching("zh")).toEqual([
      "放弃现金折扣，等于为多占用（信用期 − 折扣期）天的货款付出折扣金额的代价，折成年利率就是放弃折扣的成本。",
      "银行要求补偿性余额时，企业只能动用借款的（1 − 补偿性余额比例），实际利率 = 名义利率 ÷（1 − 补偿性余额比例）。",
      "放弃折扣的成本高于借款实际利率时，借款享受折扣；低于时放弃折扣，在信用期末付款。",
    ]);
    expect(shortTermFinancingTeaching("en")).toEqual([
      "Forgoing a cash discount means paying the discount to keep the money for the extra days between the discount and credit periods; as a yearly rate this is the cost of forgoing it.",
      "When the bank requires a compensating balance, the company can use only (1 − that ratio) of the loan, so the effective rate is the nominal rate ÷ (1 − the ratio).",
      "If forgoing costs more than the effective loan rate, borrow and take the discount; if less, forgo it and pay at the end of the credit period.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(shortTermFinancingTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-37 interpret scope (D1319)", () => {
  it("the context result is the four-key whitelist, its claims exactly one key", async () => {
    const context = await read(ma37.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "shortTermFinancing",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma37.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "forgoCost",
      "usableShare",
      "effectiveLoanRate",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["financing"]);
    const { status: _, ...whitelisted } = ma37.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma37.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the five keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => shortTermFinancingScope.accepts(request(input) as never);
    expect(accepts(ma37.inputs)).toBe(true);
    expect(accepts({ ...ma37.inputs, result: ma37.expected })).toBe(false);
    for (const { inputs } of ma37FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma37.inputs, creditDays: 30 })).toBe(false);
    for (const { inputs } of ma37RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("e: refused with credit_not_after_discount, no claims", async () => {
    const context = await read(e.inputs);
    expect(context.result).toEqual(refused);
    expect(shortTermFinancingScope.refusal(context as never)).toEqual(refused.issues);
    expect(shortTermFinancingScope.claims(context as never)).toBe("");
  });

  it("e is answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs } of ma37RuleBreaks) expect(await interpret(inputs)).toEqual(refused);
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: ShortTermFinancingInput) => {
      const context = await read(input, "en");
      expect(shortTermFinancingScope.refusal(context as never)).toBeUndefined();
      return shortTermFinancingScope.claims(context as never);
    };
    expect(await instructionOf(ma37.inputs)).toBe(
      "Claims allowed for this result: Cost of forgoing the discount = 2.00% ÷ (1 − 2.00%) × 360 ÷ (30 − 10) = 36.73%; effective loan rate = 12.00% ÷ (1 − 20.00%) = 15.00%. The 36.73% cost of forgoing the discount is above the 15.00% effective loan rate, so on this page's basis the company should borrow and pay within the discount period.",
    );
    expect(await instructionOf(contrasts.forgo.inputs)).toContain(markers.en.forgoDiscount);
    expect(await instructionOf(contrasts.w1.inputs)).toContain("= 359964000.00%;");
    for (const sentence of shortTermFinancingTeaching("en"))
      expect(shortTermFinancingInstructions).toContain(sentence);
  });
});

describe("MA-37 request-scope wiring (D1319)", () => {
  it("the registry's shortTermFinancing entry is this scope, right after sustainableGrowth", () => {
    expect(interpretScopes.shortTermFinancing).toBe(shortTermFinancingScope);
    expect(checkedInterpretRequest(request(ma37.inputs) as never)).toBe(shortTermFinancingScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("shortTermFinancing")).toBe(kinds.indexOf("sustainableGrowth") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma37FieldErrors[0]?.inputs,
      { ...ma37.inputs, creditDays: 30 },
      { ...ma37.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the five keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma37.inputs)).toBe(true);
    expect(parses(e.inputs)).toBe(true);
    expect(parses({ ...ma37.inputs, result: ma37.expected })).toBe(false);
    const { compensatingBalance: _, ...missing } = ma37.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma37FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
