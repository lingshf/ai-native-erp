// FAMA-66 (D1261) AC 4 and 5: the interpret scope's whitelist (exactly six result keys, two
// claims, no status), the request-scope wiring (registry, server schema, request check), each
// claim value's words against the 三端措辞 table — what it says and what it never says, over every
// fixed case — and the teaching paragraph's three sentences in Chinese and English.
import { type SubsequentEventsInput, subsequentEventsTeaching } from "@erp/core/application";
import {
  fa34Contrasts as contrasts,
  fa34SubsequentEvents as fa34,
  withFa34,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  subsequentEventsInstructions,
  subsequentEventsScope,
} from "../../src/application/ai-interpret-scopes/subsequent-events.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/subsequent-events.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "subsequentEvents", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  subsequentEventsScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    classification: { adjusting: "属于调整事项", non_adjusting: "属于非调整事项" },
    effect: { loss_increase: "损失调增", loss_decrease: "损失调减", none: "损益不调整" },
  },
  en: {
    classification: {
      adjusting: "this is an adjusting event",
      non_adjusting: "this is a non-adjusting event",
    },
    effect: {
      loss_increase: "loss increases by",
      loss_decrease: "loss decreases by",
      none: "profit is not adjusted",
    },
  },
} as const;
/** The 不说 list: tax payable vs deferred tax, cash flows, earlier periods, dividends, "当年". */
const never = [
  /应交所得税|递延所得税|现金流量|追溯|汇算清缴之后|股利|当年报表/u,
  /tax payable|deferred tax|cash flow|retrospect|after the annual|dividend|current year/iu,
];

const cases = [
  ["sample", fa34.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, SubsequentEventsInput][];

describe("FA-34 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language].classification))
        expect(text.includes(words), words).toBe(value === claims.classification);
      const effectSaid = claims.classification === "adjusting" ? claims.effect : undefined;
      for (const [value, words] of Object.entries(markers[language].effect))
        expect(text.includes(words), words).toBe(value === effectSaid);
      for (const words of never) expect(text).not.toMatch(words);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(subsequentEventsTeaching("zh")).toEqual([
      "判断调整与否，看资产负债表日是否已存在该状况，而不是看事项何时发生。",
      "调整事项的损益通过以前年度损益调整，扣除所得税影响后结转利润分配，先调整盈余公积，其余调整未分配利润。",
      "本页假定判决在报告年度所得税汇算清缴之前，赔偿可在报告年度税前扣除。",
    ]);
    expect(subsequentEventsTeaching("en")).toHaveLength(3);
    for (const [language, words] of [
      ["zh", never[0]],
      ["en", never[1]],
    ] as const)
      expect(subsequentEventsTeaching(language).join("")).not.toMatch(words as RegExp);
  });
});

describe("FA-34 interpret scope (D1261)", () => {
  it("the context result is the six-key whitelist, its claims exactly two keys", async () => {
    const context = await read(fa34.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(fa34.inputs);
    expect(Object.keys(context.result)).toEqual([
      "lossAdjustment",
      "taxExpenseReduction",
      "netProfitReduction",
      "surplusReserveReduction",
      "retainedEarningsReduction",
      "claims",
    ]);
    expect(Object.keys(context.result.claims)).toEqual(["classification", "effect"]);
    const { status: _, ...whitelisted } = fa34.expected;
    expect(context.result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts exactly the five keys without field issues", () => {
    const accepts = (input: unknown) => subsequentEventsScope.accepts(request(input) as never);
    expect(accepts(fa34.inputs)).toBe(true);
    expect(accepts({ ...fa34.inputs, result: fa34.expected })).toBe(false);
    expect(accepts(withFa34({ recognisedProvision: "" }))).toBe(false);
    expect(accepts(withFa34({ conditionExisted: "maybe" }))).toBe(false);
  });

  it("the Copilot claims instruction reads result.claims; the instructions carry the teaching", async () => {
    const context = await read(contrasts.lossDecrease.inputs, "en");
    const instruction = subsequentEventsScope.claims(context as never);
    expect(instruction).toContain("this is an adjusting event");
    expect(instruction).toContain("loss decreases by 200000.00");
    expect(instruction).not.toContain(markers.en.effect.loss_increase);
    const nonAdjusting = subsequentEventsScope.claims(
      (await read(contrasts.nonAdjusting.inputs)) as never,
    );
    expect(nonAdjusting).toContain("this is a non-adjusting event");
    expect(nonAdjusting).not.toMatch(/loss|profit is not adjusted/u);
    for (const sentence of subsequentEventsTeaching("en"))
      expect(subsequentEventsInstructions).toContain(sentence);
  });
});

describe("FA-34 request-scope wiring (D1261)", () => {
  it("the registry's subsequentEvents entry is this scope", () => {
    expect(interpretScopes.subsequentEvents).toBe(subsequentEventsScope);
    expect(checkedInterpretRequest(request(fa34.inputs) as never)).toBe(subsequentEventsScope);
  });

  it("the request check refuses a field issue, an unknown condition or an extra key", () => {
    for (const input of [
      withFa34({ settlement: "" }),
      withFa34({ conditionExisted: "maybe" }),
      { ...fa34.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the strict five keys and refuses a result or a field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa34.inputs)).toBe(true);
    expect(parses({ ...fa34.inputs, result: fa34.expected })).toBe(false);
    expect(parses(withFa34({ taxRate: "1.001" }))).toBe(false);
    expect(parses(withFa34({ conditionExisted: "maybe" }))).toBe(false);
  });
});
