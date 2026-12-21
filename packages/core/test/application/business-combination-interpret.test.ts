// FAMA-79 (D1315) AC 3, 4 and 5: the interpret scope's whitelist (exactly ten result keys, the
// claims exactly two, no status and no entry; the other type's figures null), no whole-set rule
// so nothing is refused, the request-scope wiring (registry right after `optionValuation`, server
// schema, request check), the claims instruction carrying the claim sentences, each claim value's
// words against the 三端措辞 table — what it says and what it never says, over every fixed case —
// and the teaching paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  type BusinessCombinationInput,
  businessCombinationTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  fa39Contrasts as contrasts,
  fa39BusinessCombination as fa39,
  fa39FieldErrors,
  withFa39,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  businessCombinationInstructions,
  businessCombinationScope,
} from "../../src/application/ai-interpret-scopes/business-combination.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/business-combination.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "businessCombination", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  businessCombinationScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    controlType: { nonCommon: /按合并成本/u, common: /按被合并方账面净资产/u },
    consideration: { exceeds: /[^不]超过/u, notExceeds: /不超过/u },
  },
  en: {
    controlType: { nonCommon: /Not under common control/u, common: /Under common control/u },
    consideration: { exceeds: /exceeds the/u, notExceeds: /does not exceed the/u },
  },
} as const;
/** The 不说 list for every result (D1315). */
const never = {
  zh: /减值|抵销|编制合并|分步|反向购买|递延所得税|直接相关费用|或有对价|应当合并|应当收购|属于同一控制|属于非同一控制/u,
  en: /impair|eliminat|preparing consolidated|in stages|reverse acquisition|deferred tax|directly attributable|contingent consideration|should combine|should acquire|qualifies as/iu,
};
const whitelist = [
  "fairShare",
  "goodwill",
  "bargainGain",
  "nonControllingInterest",
  "bookShare",
  "difference",
  "premiumReduced",
  "retainedReduced",
  "premiumAdded",
  "claims",
];

const cases = [
  ["sample", fa39.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, BusinessCombinationInput][];

describe("FA-39 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const values = figuresOf(input).claims as unknown as Record<string, string>;
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [claim, phrases] of Object.entries(markers[language]))
        for (const [value, words] of Object.entries(phrases))
          expect(words.test(text), `${claim} ${value}`).toBe(value === values[claim]);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(businessCombinationTeaching("zh")).toEqual([
      "参与合并的企业在合并前后均受同一方最终控制且非暂时性的，为同一控制下的企业合并：合并方按被合并方账面净资产的份额确认长期股权投资，与支付对价的差额调整资本公积（股本溢价），不足冲减的调整留存收益。",
      "其余为非同一控制下的企业合并：购买方按合并成本确认长期股权投资，合并成本超过所取得可辨认净资产公允价值份额的差额，在合并财务报表中确认为商誉。",
      "合并成本小于该份额的差额，经复核后计入当期损益。",
    ]);
    expect(businessCombinationTeaching("en")).toEqual([
      "Under common control (the same party ultimately controls both entities before and after, not transitorily) the acquirer carries the investment at its share of book net assets, and the difference from the price goes to share premium, then retained earnings.",
      "Otherwise it is carried at cost, and any excess over the share of identifiable net assets at fair value is consolidated goodwill.",
      "A shortfall below that share is, after reassessment, recognised in profit or loss.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(businessCombinationTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("FA-39 interpret scope (D1315)", () => {
  it("the context result is the ten-key whitelist, its claims exactly two keys", async () => {
    const context = await read(fa39.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "businessCombination",
      false,
      "en",
    ]);
    expect(context.input).toEqual(fa39.inputs);
    expect(Object.keys(context.result)).toEqual(whitelist);
    expect(Object.keys(context.result.claims)).toEqual(["controlType", "consideration"]);
    const { status: _, controlType: __, entries: ___, ...whitelisted } = fa39.expected;
    expect(context.result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"entries"|"account"|"side"/u);
  });

  it("under common control (a) the four fair-value figures are null, the five book ones sent", async () => {
    const { result } = await read(contrasts.common.inputs);
    const values = Object.values(result).slice(0, 9);
    expect(values).toEqual([
      null,
      null,
      null,
      null,
      "6400000.00",
      "2600000.00",
      "500000.00",
      "2100000.00",
      "0.00",
    ]);
  });

  it("accepts the six keys without field issues", () => {
    const accepts = (input: unknown) => businessCombinationScope.accepts(request(input) as never);
    expect(accepts(fa39.inputs)).toBe(true);
    expect(accepts({ ...fa39.inputs, result: fa39.expected })).toBe(false);
    expect(accepts(withFa39({ consideration: "" }))).toBe(false);
    expect(accepts(withFa39({ controlType: "merger" }))).toBe(false);
    expect(accepts({ ...fa39.inputs, sharePercent: 80 })).toBe(false);
  });

  it("nothing is refused: the sample asks the model once", async () => {
    const calls = { count: 0 };
    const port = {
      complete: async () => {
        calls.count += 1;
        return "answer";
      },
    };
    const sent = request(fa39.inputs);
    const reads = { context: () => readInterpretContext(undefined as never, sent as never) };
    const service = new AiInterpretService(reads, port as never);
    expect(await service.interpret(sent as never)).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
    expect("refusal" in businessCombinationScope).toBe(false);
  });

  it("the claims instruction has the claim sentences, amounts unformatted", async () => {
    const instructionOf = async (input: BusinessCombinationInput) =>
      businessCombinationScope.claims((await read(input, "en")) as never);
    expect(await instructionOf(fa39.inputs)).toBe(
      "Claims allowed for this result: Not under common control: the investment is carried at the 9000000.00 cost; the share of net assets at fair value is 8000000.00 and the non-controlling interest 2000000.00. The 9000000.00 cost exceeds the 8000000.00 share, so the 1000000.00 difference is goodwill in the consolidated statements.",
    );
    expect(await instructionOf(contrasts.premiumAdded.inputs)).toBe(
      "Claims allowed for this result: Under common control: the investment is carried at 80.00% of book net assets, 6400000.00, with no goodwill. The 6000000.00 paid does not exceed the 6400000.00 initial cost, so the 400000.00 difference is added to share premium.",
    );
    for (const sentence of businessCombinationTeaching("en"))
      expect(businessCombinationInstructions).toContain(sentence);
  });
});

describe("FA-39 request-scope wiring (D1315)", () => {
  it("the registry's businessCombination entry is this scope, right after optionValuation", () => {
    expect(interpretScopes.businessCombination).toBe(businessCombinationScope);
    expect(checkedInterpretRequest(request(fa39.inputs) as never)).toBe(businessCombinationScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("businessCombination")).toBe(kinds.indexOf("optionValuation") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withFa39({ consideration: "" }),
      { ...fa39.inputs, sharePercent: 80 },
      { ...fa39.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the six keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa39.inputs)).toBe(true);
    expect(parses({ ...fa39.inputs, result: fa39.expected })).toBe(false);
    for (const { inputs, issues } of fa39FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
