// FAMA-88 (D1336) AC 4 and 6, without a sale: the interpret scope's whitelist is exactly three
// result keys (the financial liability, the entry's total and the claims, both `notSale`), never
// a sale figure; i and r3s ask the model once (r3s breaks rule 3 only for a sale); the claims
// instruction says the asset stays, word for word as the recompute output; and each claim value's
// words in Chinese and English appear only for its own result.
import {
  AiInterpretService,
  calculateSaleLeaseback,
  readInterpretContext,
  type SaleLeasebackInput,
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackFieldText,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { saleLeasebackScope } from "../../src/application/ai-interpret-scopes/sale-leaseback.ts";
import { fa43Sample, withFa43 } from "../support/sale-leaseback-sample.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "saleLeaseback", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  saleLeasebackScope.read(undefined, request(input, language) as never);

const i = withFa43({ transfer: "notSale" });
const r3s = withFa43({ transfer: "notSale", annualRent: "750000.00" });
const SALE_KEYS = [
  "annuityFactor",
  "presentValue",
  "offMarketAmount",
  "marketValue",
  "rightOfUseAsset",
  "totalGain",
  "recognisedGain",
  "retainedGain",
  "leaseLiability",
  "extraFinancing",
];

/** Each claim value's phrase (三端措辞): whole claim words, never the teaching paragraph's. */
const markers: Record<Language, Record<string, Record<string, string>>> = {
  zh: {
    pricing: {
      aboveFair: "高于资产公允价值",
      belowFair: "低于资产公允价值",
      atFair: "等于资产公允价值",
      notSale: "继续确认该资产",
    },
    gainShare: {
      mostDeferred: "保留的权利占多数",
      mostRecognized: "转让给出租人的权利占多数",
      even: "恰为公允价值的一半",
      notSale: "不终止确认资产",
    },
  },
  en: {
    pricing: {
      aboveFair: " exceeds fair value",
      belowFair: " is below fair value",
      atFair: " equals fair value",
      notSale: "the asset stays at",
    },
    gainShare: {
      mostDeferred: "most rights stay",
      mostRecognized: "most rights pass",
      even: "exactly half",
      notSale: "No derecognition",
    },
  },
};

/** A valid input's claims and claim sentences, amounts as the result gives them. */
function claimText(language: Language, input: SaleLeasebackInput) {
  const result = calculateSaleLeaseback(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  const figures = saleLeasebackClaimFigures({
    ...result,
    carryingAmount: saleLeasebackFieldText("carryingAmount", input.carryingAmount),
    price: saleLeasebackFieldText("price", input.price),
  });
  return {
    claims: result.claims,
    text: saleLeasebackClaimText(language, result.claims, figures).join(""),
  };
}

describe("FA-43 interpret scope without a sale (D1336)", () => {
  it.each([
    ["i", i],
    ["r3s", r3s],
  ] as const)("%s: the context result is the three-key whitelist", async (_, input) => {
    const context = await read(input, "en");
    expect(context.input).toEqual(input);
    expect(context.result).toEqual({
      financialLiability: "5400000.00",
      entryTotal: "5400000.00",
      claims: { pricing: "notSale", gainShare: "notSale" },
    });
    expect(Object.keys(context.result)).toEqual(["financialLiability", "entryTotal", "claims"]);
    for (const key of [...SALE_KEYS, "status", "transfer"])
      expect(context.result).not.toHaveProperty(key);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"company"|"month"|2026-01/u);
    expect(saleLeasebackScope.refusal(context as never)).toBeUndefined();
  });

  it("i and r3s each ask the model once", async () => {
    const calls = { count: 0 };
    const port = {
      complete: async () => {
        calls.count += 1;
        return "answer";
      },
    };
    for (const input of [i, r3s]) {
      const sent = request(input);
      const reads = { context: () => readInterpretContext(undefined as never, sent as never) };
      const answer = await new AiInterpretService(reads, port as never).interpret(sent as never);
      expect(answer).toEqual({ status: "answer", text: "answer" });
    }
    expect(calls.count).toBe(2);
  });

  it("the claims instruction says the asset stays and the price is a financial liability", async () => {
    const context = await read(i, "en");
    expect(saleLeasebackScope.claims(context as never)).toBe(
      "Claims allowed for this result: The transfer is not a sale: the asset stays at 3000000.00; the 5400000.00 received is a financial liability. No derecognition, no right-of-use asset, no gain.",
    );
  });
});

describe("FA-43 claim words (三端措辞)", () => {
  const cases: [string, SaleLeasebackInput][] = [
    ["sample", fa43Sample],
    ["a", withFa43({ annualRent: "200000.00" })],
    ["b", withFa43({ term: "1", annualRent: "3045000.00" })],
    ["c", withFa43({ price: "4600000.00" })],
    ["f", withFa43({ price: "5000000.00" })],
    ["h", withFa43({ price: "5000000.00", term: "1", annualRent: "2625000.00" })],
    ["i", i],
    ["r3s", r3s],
  ];
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    for (const language of ["zh", "en"] as const) {
      const { claims, text } = claimText(language, input);
      for (const [claim, values] of Object.entries(markers[language]))
        for (const [value, words] of Object.entries(values))
          expect(text.includes(words), words).toBe(claims[claim as keyof typeof claims] === value);
    }
  });
});
