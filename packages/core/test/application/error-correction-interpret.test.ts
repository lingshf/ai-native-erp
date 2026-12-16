// FAMA-67 (D1263) AC 4 and 5: the interpret scope's whitelist (exactly six result keys, two
// claims, no status), the request-scope wiring (registry, server schema, request check), each
// claim value's words against the 三端措辞 table — what it says and what it never says, over every
// fixed case — and the teaching paragraph's three sentences in Chinese and English.
import { type ErrorCorrectionInput, errorCorrectionTeaching } from "@erp/core/application";
import {
  fa35Contrasts as contrasts,
  fa35ErrorCorrection as fa35,
  withFa35,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  errorCorrectionInstructions,
  errorCorrectionScope,
} from "../../src/application/ai-interpret-scopes/error-correction.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/error-correction.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "errorCorrection", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  errorCorrectionScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    method: { retrospective_restatement: "采用追溯重述法", current_period: "直接计入本期损益" },
    effect: {
      profit_overstated: "前期利润多计",
      profit_understated: "前期利润少计",
      none: "没有需要更正的金额",
    },
  },
  en: {
    method: {
      retrospective_restatement: "so it is restated retrospectively",
      current_period: "it is corrected in current-period profit or loss",
    },
    effect: {
      profit_overstated: "was overstated by",
      profit_understated: "was understated by",
      none: "there is no amount to correct",
    },
  },
} as const;
/** The 不说 list for every result: tax split, cash flows, other changes, impracticability, notes. */
const never = {
  zh: /应交所得税|递延所得税|现金流量|会计政策变更|会计估计变更|不切实可行|附注/u,
  en: /tax payable|deferred tax|cash flow|policy change|change in (accounting )?estimate|impracticable|notes/iu,
};
/** What each method must never say (三端措辞): this year's profit, or a restatement. */
const neverFor = {
  retrospective_restatement: {
    zh: /调整本年利润|计入本年损益|计入本期损益/u,
    en: /this year's profit|current-period profit/iu,
  },
  current_period: {
    zh: /采用追溯|追溯重述法|年初未分配利润调减/u,
    en: /is restated retrospectively|opening undistributed profit decrease/iu,
  },
} as const;

const cases = [
  ["sample", fa35.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, ErrorCorrectionInput][];

describe("FA-35 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language].method))
        expect(text.includes(words), words).toBe(value === claims.method);
      for (const [value, words] of Object.entries(markers[language].effect))
        expect(text.includes(words), words).toBe(value === claims.effect);
      expect(text).not.toMatch(never[language]);
      expect(text).not.toMatch(neverFor[claims.method][language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(errorCorrectionTeaching("zh")).toEqual([
      "差错是否重要决定更正方法：重要的前期差错追溯重述，不重要的计入发现当期的损益。",
      "追溯重述时，费用调整额先扣除所得税影响，净影响按法定比例调整年初盈余公积，其余调整年初未分配利润；本期更正时年初留存收益不调整，盈余公积在年末按本年净利润提取，所以这两项为 0。",
      "本页假定该费用可在税前扣除。",
    ]);
    expect(errorCorrectionTeaching("en")).toHaveLength(3);
    for (const language of ["zh", "en"] as const)
      expect(errorCorrectionTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("FA-35 interpret scope (D1263)", () => {
  it("the context result is the six-key whitelist, its claims exactly two keys", async () => {
    const context = await read(fa35.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(fa35.inputs);
    expect(Object.keys(context.result)).toEqual([
      "expenseAdjustment",
      "taxExpenseReduction",
      "netProfitReduction",
      "surplusReserveReduction",
      "retainedEarningsReduction",
      "claims",
    ]);
    expect(Object.keys(context.result.claims)).toEqual(["method", "effect"]);
    const { status: _, ...whitelisted } = fa35.expected;
    expect(context.result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts exactly the five keys without field issues", () => {
    const accepts = (input: unknown) => errorCorrectionScope.accepts(request(input) as never);
    expect(accepts(fa35.inputs)).toBe(true);
    expect(accepts({ ...fa35.inputs, result: fa35.expected })).toBe(false);
    expect(accepts(withFa35({ recordedExpense: "" }))).toBe(false);
    expect(accepts(withFa35({ material: "maybe" }))).toBe(false);
  });

  it("the Copilot claims instruction reads result.claims; the instructions carry the teaching", async () => {
    const context = await read(contrasts.profitUnderstated.inputs, "en");
    const instruction = errorCorrectionScope.claims(context as never);
    expect(instruction).toContain(markers.en.method.retrospective_restatement);
    expect(instruction).toContain("was understated by 300000.00");
    expect(instruction).not.toContain(markers.en.effect.profit_overstated);
    const immaterial = errorCorrectionScope.claims(
      (await read(contrasts.immaterialNoDifference.inputs)) as never,
    );
    expect(immaterial).toContain(markers.en.method.current_period);
    expect(immaterial).toContain(markers.en.effect.none);
    expect(immaterial).not.toMatch(neverFor.current_period.en);
    for (const sentence of errorCorrectionTeaching("en"))
      expect(errorCorrectionInstructions).toContain(sentence);
  });
});

describe("FA-35 request-scope wiring (D1263)", () => {
  it("the registry's errorCorrection entry is this scope", () => {
    expect(interpretScopes.errorCorrection).toBe(errorCorrectionScope);
    expect(checkedInterpretRequest(request(fa35.inputs) as never)).toBe(errorCorrectionScope);
  });

  it("the request check refuses a field issue, an unknown materiality or an extra key", () => {
    for (const input of [
      withFa35({ correctExpense: "" }),
      withFa35({ material: "maybe" }),
      { ...fa35.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the strict five keys and refuses a result or a field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa35.inputs)).toBe(true);
    expect(parses({ ...fa35.inputs, result: fa35.expected })).toBe(false);
    expect(parses(withFa35({ taxRate: "1.001" }))).toBe(false);
    expect(parses(withFa35({ material: "maybe" }))).toBe(false);
  });
});
