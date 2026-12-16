// FAMA-64 (D1256) AC 3, 5, 6 and 7: the interpret scope's whitelist (exactly eleven result keys,
// two claims, no status or D1), the whole-set rules refused before the model is asked, the
// request-scope wiring (registry, server schema, request check), each claim value's words against
// the 三端措辞 table — what it says and what it never says, over every fixed case — and the
// fixed principle's three sentences in Chinese and English.
import { type HeldForSaleInput, heldForSalePrinciple } from "@erp/core/application";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import {
  fa33Contrasts as contrasts,
  fa33HeldForSale as fa33,
  fa33RuleBreaks,
  withFa33,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  heldForSaleInstructions,
  heldForSaleScope,
} from "../../src/application/ai-interpret-scopes/held-for-sale.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { claimText, figuresOf, type Language } from "../support/held-for-sale.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "heldForSale", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  heldForSaleScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    classification: { impaired: "划分为持有待售时减记", none: "不减记" },
    remeasurement: {
      impairment: "继续减记",
      reversal: "计入当期损益",
      capped: "不确认",
      none: "不调整",
    },
  },
  en: {
    classification: { impaired: "it is written down by", none: "no write-down" },
    remeasurement: {
      impairment: "written down by a further",
      reversal: "through profit or loss",
      capped: "is not recognised",
      none: "no adjustment",
    },
  },
} as const;
const never = [
  /处置组|终止经营|出售利得|出售损失|不再划分|计提折旧|摊销|递延所得税|转回划分前|一并调整|不超过原值|恢复到原值|全额转回/u,
  /disposal group|discontinued|gain on sale|loss on sale|ceas|depreciat|amortis|deferred tax|original cost|in full|restored to cost/iu,
];

const cases = [
  ["sample", fa33.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, HeldForSaleInput][];

describe("FA-33 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input);
      for (const claim of ["classification", "remeasurement"] as const) {
        for (const [value, words] of Object.entries(markers[language][claim])) {
          expect(text[claim].includes(words), words).toBe(value === claims[claim]);
        }
      }
      for (const words of never)
        expect(`${text.classification}${text.remeasurement}`).not.toMatch(words);
    }
  });

  it("an impairment never says reversed; a capped increase never says in full", () => {
    expect(claimText("zh", contrasts.zeroClosingNet.inputs).remeasurement).toBe(
      "资产负债表日继续减记 500,000.00，确认资产减值损失。",
    );
    expect(claimText("zh", contrasts.capped.inputs).remeasurement).toBe(
      "在划分后确认的减值内转回 50,000.00；账面价值以划分时的 550,000.00 为限，净额增加中 35,000.00 不确认。",
    );
  });

  it("the fixed principle is the task book's three sentences, never the forbidden words", () => {
    expect(heldForSalePrinciple("zh")).toEqual([
      "划分为持有待售时，按账面价值与公允价值减去出售费用后的净额孰低计量。",
      "持有待售期间不计提折旧。",
      "资产负债表日净额增加的，在划分后确认的减值金额内转回；划分前确认的减值不转回。",
    ]);
    expect(heldForSalePrinciple("en")).toEqual([
      "At classification, the asset is measured at the lower of its carrying amount and fair value less costs to sell.",
      "It is not depreciated while held for sale.",
      "A later increase is reversed only up to the impairment recognised since classification; impairment recognised before classification is not reversed.",
    ]);
  });
});

describe("FA-33 interpret scope (D1256)", () => {
  it("the context result is the eleven-key whitelist, its claims exactly two keys", async () => {
    const context = await read(fa33.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(fa33.inputs);
    expect(Object.keys(context.result)).toEqual([
      "bookValue",
      "classificationNet",
      "classificationImpairment",
      "carryingAmountAfterClassification",
      "closingNet",
      "closingImpairment",
      "reversal",
      "unrecognisedIncrease",
      "closingCarryingAmount",
      "impairmentAllowance",
      "claims",
    ]);
    const { status: _, ...whitelisted } = fa33.expected;
    expect(context.result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"change"|"closingChange"|"d1"/iu);
  });

  it("accepts exactly the seven keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => heldForSaleScope.accepts(request(input) as never);
    expect(accepts(fa33.inputs)).toBe(true);
    expect(accepts({ ...fa33.inputs, result: fa33.expected })).toBe(false);
    expect(accepts(withFa33({ cost: "" }))).toBe(false);
    expect(accepts(fa33RuleBreaks[3]?.inputs)).toBe(true);
  });

  it.each(fa33RuleBreaks.map((rule) => [rule.issues.join(" + "), rule] as const))(
    "%s: refused with its codes in order, no claims",
    async (_, rule) => {
      const context = await read(rule.inputs);
      expect(heldForSaleScope.refusal(context as never)).toEqual(
        rule.issues.map((code) => ({ path: [], code })),
      );
      expect(heldForSaleScope.claims(context as never)).toBe("");
    },
  );

  it("a calculated result is not refused; the Copilot claims instruction reads result.claims", async () => {
    const context = await read(contrasts.capped.inputs, "en");
    expect(heldForSaleScope.refusal(context as never)).toBeUndefined();
    const instruction = heldForSaleScope.claims(context as never);
    expect(instruction).toContain("50000.00 is reversed");
    expect(instruction).toContain("35000.00 of the increase is not recognised");
    expect(instruction).not.toContain(markers.en.remeasurement.impairment);
    for (const sentence of heldForSalePrinciple("en")) {
      expect(heldForSaleInstructions).toContain(sentence);
    }
  });
});

describe("FA-33 request-scope wiring (D1256)", () => {
  it("the registry's heldForSale entry is this scope", () => {
    expect(interpretScopes.heldForSale).toBe(heldForSaleScope);
    expect(checkedInterpretRequest(request(fa33.inputs) as never)).toBe(heldForSaleScope);
  });

  it("the request check refuses a field issue or an extra key", () => {
    for (const input of [withFa33({ cost: "" }), { ...fa33.inputs, note: "" }]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the strict seven keys and refuses a result or a field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa33.inputs)).toBe(true);
    expect(parses(fa33RuleBreaks[3]?.inputs)).toBe(true);
    expect(parses({ ...fa33.inputs, result: fa33.expected })).toBe(false);
    expect(parses(withFa33({ closingCostsToSell: "1.001" }))).toBe(false);
  });
});
