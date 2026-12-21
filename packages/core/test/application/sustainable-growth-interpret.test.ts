// FAMA-80 (D1316) AC 4 and 5: the interpret scope's whitelist (exactly four keys: the three
// figures and the claim, no status, the five inputs only in `input`), the whole-set rule f refused
// before the model is asked (200 with invalid, no model call), the request-scope wiring (registry
// right after `optionValuation`, server schema, request check), the claims instruction carrying
// the method and claim sentences, each claim value's words against the 三端措辞 table — what it
// says and what it never says, over every fixed case — and the teaching paragraph's three
// sentences in Chinese and English.
import {
  AiInterpretService,
  readInterpretContext,
  type SustainableGrowthInput,
  sustainableGrowthTeaching,
} from "@erp/core/application";
import {
  ma36Contrasts as contrasts,
  ma36FieldErrors,
  ma36RuleBreaks,
  ma36SustainableGrowth as ma36,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import {
  sustainableGrowthInstructions,
  sustainableGrowthScope,
} from "../../src/application/ai-interpret-scopes/sustainable-growth.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/sustainable-growth.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "sustainableGrowth", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  sustainableGrowthScope.read(undefined, request(input, language) as never);
const [f] = ma36RuleBreaks as [(typeof ma36RuleBreaks)[number]];
const refused = { status: "invalid", issues: [{ path: [], code: "retained_roe_not_below_one" }] };

/** Each claim value's phrase. */
const markers = {
  zh: {
    within: "不超过可持续增长率",
    retentionCloses: "利润留存率需提高到",
    retentionCannotClose: "只提高留存做不到",
  },
  en: {
    within: "does not exceed the",
    retentionCloses: "retention must rise to",
    retentionCannotClose: "so the company must improve efficiency",
  },
} as const;
/** The 不说 list for every result (D1316 三端措辞, this page's NEVER list). */
const never = {
  zh: /期初|内含增长率|外部融资|增发多少|借多少|应当增长|不应当增长|应该增长|最优|更好/u,
  en: /opening equity|beginning|internal growth|external financing|how many shares|how much to borrow|should grow|should not grow|optimal|\bbest\b|\bbetter\b/iu,
};

const cases = [
  ["sample", ma36.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, SustainableGrowthInput][];

describe("MA-36 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own value's words, in Chinese and English", (_, input) => {
    const { gap } = figuresOf(input).claims;
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(value === gap);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(sustainableGrowthTeaching("zh")).toEqual([
      "可持续增长率是不增发新股、不回购股票，经营效率和财务政策不变时，销售所能达到的最大增长率。",
      "按期末权益计算，可持续增长率 = 权益净利率 × 利润留存率 ÷（1 − 权益净利率 × 利润留存率）。",
      "计划增长率超过它时，需要提高销售净利率、资产周转率、权益乘数或利润留存率，或者增发新股，否则资金不足。",
    ]);
    expect(sustainableGrowthTeaching("en")).toEqual([
      "The sustainable growth rate is the highest sales growth a company can reach without issuing or buying back shares while its efficiency and financial policy stay unchanged.",
      "On closing balances it equals return on equity × retention ÷ (1 − return on equity × retention).",
      "Growth above it needs a higher margin, turnover, equity multiplier or retention, or new shares; otherwise funds run short.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(sustainableGrowthTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-36 interpret scope (D1316)", () => {
  it("the context result is the four-key whitelist, its claims exactly one key", async () => {
    const context = await read(ma36.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "sustainableGrowth",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma36.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "returnOnEquity",
      "sustainableGrowth",
      "requiredRetention",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["gap"]);
    const { status: _, ...whitelisted } = ma36.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma36.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the five keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => sustainableGrowthScope.accepts(request(input) as never);
    expect(accepts(ma36.inputs)).toBe(true);
    expect(accepts({ ...ma36.inputs, result: ma36.expected })).toBe(false);
    for (const { inputs } of ma36FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma36.inputs, profitMargin: 10 })).toBe(false);
    for (const { inputs } of ma36RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("f: refused with retained_roe_not_below_one, no claims", async () => {
    const context = await read(f.inputs);
    expect(context.result).toEqual(refused);
    expect(sustainableGrowthScope.refusal(context as never)).toEqual(refused.issues);
    expect(sustainableGrowthScope.claims(context as never)).toBe("");
  });

  it("f is answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs } of ma36RuleBreaks) expect(await interpret(inputs)).toEqual(refused);
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: SustainableGrowthInput) => {
      const context = await read(input, "en");
      expect(sustainableGrowthScope.refusal(context as never)).toBeUndefined();
      return sustainableGrowthScope.claims(context as never);
    };
    expect(await instructionOf(ma36.inputs)).toBe(
      "Claims allowed for this result: Return on equity is 20.00%, so the sustainable growth rate is 20.00% × 40.00% ÷ (1 − 20.00% × 40.00%) = 8.70%. Planned growth of 12.00% exceeds the 8.70% sustainable rate; with the other ratios unchanged, retention must rise to 53.57%.",
    );
    expect(await instructionOf(contrasts.within.inputs)).toContain(markers.en.within);
    expect(await instructionOf(contrasts.w1.inputs)).toContain("= 99999999999900.00%.");
    for (const sentence of sustainableGrowthTeaching("en"))
      expect(sustainableGrowthInstructions).toContain(sentence);
  });
});

describe("MA-36 request-scope wiring (D1316)", () => {
  it("the registry's sustainableGrowth entry is this scope, right after businessCombination", () => {
    expect(interpretScopes.sustainableGrowth).toBe(sustainableGrowthScope);
    expect(checkedInterpretRequest(request(ma36.inputs) as never)).toBe(sustainableGrowthScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("sustainableGrowth")).toBe(kinds.indexOf("businessCombination") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma36FieldErrors[0]?.inputs,
      { ...ma36.inputs, profitMargin: 10 },
      { ...ma36.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the five keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma36.inputs)).toBe(true);
    expect(parses(f.inputs)).toBe(true);
    expect(parses({ ...ma36.inputs, result: ma36.expected })).toBe(false);
    const { plannedGrowth: _, ...missing } = ma36.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma36FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
