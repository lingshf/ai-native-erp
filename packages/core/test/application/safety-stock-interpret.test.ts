// FAMA-93 (D1348) AC 4 and 5: the interpret scope's whitelist (four keys: meanDemand, options,
// lowest and claims — no status, no tie, the thirteen inputs only in `input`), the whole-set rules
// x1, x1′, x2, x2″ and x1+x2 refused before the model is asked (200 with invalid, no model call),
// the request-scope wiring (registry right after `customerLoyaltyPoints`, D1347 ⑥; server schema;
// request check), the claims instruction carrying the method and claim sentences, and each claim
// value's words against the 三端措辞 table — what it says and what it never says, over every fixed
// case, teaching included.
import {
  AiInterpretService,
  readInterpretContext,
  type SafetyStockInput,
  safetyStockClaimFigures,
  safetyStockClaimText,
  safetyStockTeaching,
} from "@erp/core/application";
import {
  ma43Contrasts as contrasts,
  ma43FieldErrors,
  ma43RuleBreaks,
  ma43SafetyStock as ma43,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import {
  safetyStockInstructions,
  safetyStockScope,
} from "../../src/application/ai-interpret-scopes/safety-stock.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { figuresOf, grouped } from "../support/safety-stock.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "safetyStock", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  safetyStockScope.read(undefined, request(input, language) as never);
const refusalOf = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** Each claim value's phrase, by claim. */
const markers = {
  zh: {
    safetyStock: { positive: "时总成本最低：", none: "不设保险储备" },
    stockout: { remaining: "此时仍可能缺货", none: "概率为 0" },
  },
  en: {
    safetyStock: { positive: "of safety stock:", none: "with no safety stock" },
    stockout: { remaining: "Shortages are still possible", none: "with probability 0" },
  },
} as const;
/**
 * The 不说 list for every result (D1348 ⑧, this page's NEVER list), teaching included. The
 * instructions name some of these words only to forbid them, so they are not checked against it.
 */
const never = {
  zh: /分录|一定|保证|应当|建议|最优|最佳|经济订货量|服务水平|正态分布|标准差/u,
  en: /journal|guarantee|\bshould\b|recommend|optimal|\bbest\b|economic order quantity|\beoq\b|service level|normal distribution|standard deviation/iu,
};

const cases = [
  ["sample", ma43.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, SafetyStockInput][];

const claimTextOf = (language: Language, input: SafetyStockInput) => {
  const result = figuresOf(input);
  const figures = safetyStockClaimFigures(result, input, grouped);
  return safetyStockClaimText(language, result.claims, figures).join("");
};

describe("MA-43 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimTextOf(language, input);
      for (const claim of ["safetyStock", "stockout"] as const)
        for (const [value, words] of Object.entries(markers[language][claim]))
          expect(text.includes(words), words).toBe(claims[claim] === value);
      const full = [text, ...safetyStockTeaching(language)].join("");
      expect(full).not.toMatch(never[language]);
    }
  });
});

describe("MA-43 interpret scope (D1348)", () => {
  it("the context result is the whitelist, each part exactly its keys", async () => {
    const context = await read(ma43.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "safetyStock",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma43.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual(["meanDemand", "options", "lowest", "claims"]);
    const option = [
      "safetyStock",
      "reorderPoint",
      "expectedShortage",
      "stockoutCost",
      "carryingCost",
      "totalCost",
    ];
    for (const each of [...result.options, result.lowest])
      expect(Object.keys(each)).toEqual(option);
    expect(Object.keys(result.claims)).toEqual(["safetyStock", "stockout"]);
    const { tie: _tie, lowestIndex: _index, ...whitelist } = ma43.expected;
    expect(result).toEqual(whitelist);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"tie"|"lowestIndex"/u);
    for (const field of Object.keys(ma43.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the thirteen keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => safetyStockScope.accepts(request(input) as never);
    expect(accepts(ma43.inputs)).toBe(true);
    expect(accepts({ ...ma43.inputs, result: ma43.expected })).toBe(false);
    for (const { inputs } of ma43FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma43.inputs, ordersPerYear: 12 })).toBe(false);
    for (const { inputs } of ma43RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  const names = ["x1", "x1′", "x2", "x2″", "x1+x2"];
  it.each(
    ma43RuleBreaks.map((example, at) => [names[at], example.issues.join(", "), example] as const),
  )("%s (%s): refused with its rule, no claims", async (_, __, { inputs, issues }) => {
    const context = await read(inputs);
    expect(context.result).toEqual(refusalOf(issues));
    expect(safetyStockScope.refusal(context as never)).toEqual(refusalOf(issues).issues);
    expect(safetyStockScope.claims(context as never)).toBe("");
  });

  it("the five rule breaks are answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs, issues } of ma43RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusalOf(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: SafetyStockInput) => {
      const context = await read(input, "en");
      expect(safetyStockScope.refusal(context as never)).toBeUndefined();
      return safetyStockScope.claims(context as never);
    };
    expect(await instructionOf(ma43.inputs)).toBe(
      "Claims allowed for this result: Mean lead-time demand is 100.00 and the reorder point 110.00; annual stockout cost 24.00, safety stock carrying cost 30.00, total 54.00. Total cost is lowest with 10.00 of safety stock: its carrying cost is below the stockout cost it saves. Shortages are still possible: expected shortage per order is 0.50.",
    );
    const { safetyStock, stockout } = markers.en;
    const certain = await instructionOf(contrasts.certain.inputs);
    expect([certain.includes(safetyStock.none), certain.includes(stockout.none)]).toEqual([
      true,
      true,
    ]);
    expect(await instructionOf(contrasts.costlyStockout.inputs)).toContain(stockout.none);
    expect(await instructionOf(contrasts.cheapStockout.inputs)).toContain(safetyStock.none);
    for (const sentence of safetyStockTeaching("en"))
      expect(safetyStockInstructions).toContain(sentence);
  });
});

describe("MA-43 request-scope wiring (D1348)", () => {
  it("the registry's safetyStock entry is this scope, right after customerLoyaltyPoints (D1347 ⑥)", () => {
    expect(interpretScopes.safetyStock).toBe(safetyStockScope);
    expect(checkedInterpretRequest(request(ma43.inputs) as never)).toBe(safetyStockScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("safetyStock")).toBe(kinds.indexOf("customerLoyaltyPoints") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma43FieldErrors[0]?.inputs,
      { ...ma43.inputs, ordersPerYear: 12 },
      { ...ma43.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the thirteen keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma43.inputs)).toBe(true);
    for (const { inputs } of ma43RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...ma43.inputs, result: ma43.expected })).toBe(false);
    const { probability5: _, ...missing } = ma43.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma43FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
