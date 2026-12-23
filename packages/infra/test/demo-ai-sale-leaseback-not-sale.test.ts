import {
  type AiInterpretContext,
  aiInterpretLimits,
  type SaleLeasebackInput,
  saleLeasebackClaimValues,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  NEVER,
  opening,
  principles,
  saleLeasebackContext,
  saleLeasebackResult,
} from "./support/demo-answer-cases-sale-leaseback.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/sale-leaseback-claim-patterns.ts";
import { fa43Cases, fa43Sample } from "./support/sale-leaseback-cases.ts";

// FAMA-88 (D1336) AC 4 and 6, without a sale: i and r3s say the asset stays and the price is a
// financial liability, never a present value or a right-of-use asset figure; word for word as
// recompute-fama88.out.txt prints i. Then the D990 structural bounds over the ten claim
// combinations × Chinese and English × teaching, and the search's starts covering all ten.
type Language = "zh" | "en";
const answer = (language: Language, input: SaleLeasebackInput, teaching = true) =>
  demoInterpretAnswer({
    ...saleLeasebackContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: SaleLeasebackInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** recompute-fama88.out.txt `== answers`: i, each sentence after the opening. */
const printedI = {
  zh: [
    "转让不属于销售；资产账面价值 3,000,000.00、公允价值 5,000,000.00，转让价格 5,400,000.00；租回 10 年，每年年末支付租金 480,000.00，折现率 5.00%。",
    "本次不计算租赁付款额现值与使用权资产。",
    "转让不属于销售：继续确认该资产，账面价值 3,000,000.00 不变；收到的 5,400,000.00 确认为金融负债。",
    "不终止确认资产，不确认使用权资产，也不确认处置利得。",
  ],
  en: [
    "The transfer is not a sale; carrying amount 3,000,000.00, fair value 5,000,000.00, price 5,400,000.00; 10-year leaseback, 480,000.00 a year in arrears at 5.00%.",
    "No lease present value or right-of-use asset is computed.",
    "The transfer is not a sale: the asset stays at 3,000,000.00; the 5,400,000.00 received is a financial liability.",
    "No derecognition, no right-of-use asset, no gain.",
  ],
};
const notSales = [
  ["i", fa43Cases.i.input],
  ["r3s", fa43Cases.r3s.input],
] as const;

const { pricing: everyPricing, gainShare: everyGainShare } = saleLeasebackClaimValues;
/** The ten reachable combinations: `notSale` only with `notSale`, the other nine for a sale. */
const combinations = everyPricing.flatMap((pricing) =>
  everyGainShare
    .filter((gainShare) => (pricing === "notSale") === (gainShare === "notSale"))
    .map((gainShare) => `${pricing}/${gainShare}`),
);
const WIDEST = "999999999.99";
const saleFigures = [
  "presentValue",
  "offMarketAmount",
  "marketValue",
  "rightOfUseAsset",
  "totalGain",
  "recognisedGain",
  "retainedGain",
  "leaseLiability",
  "extraFinancing",
  "entryTotal",
];

/** Every placeholder as wide as D1336 D990 sets it (recompute-fama88.py): 14-character amounts. */
function lengthOf(language: Language, teaching: boolean, combination: string) {
  const [pricing, gainShare] = combination.split("/");
  const notSale = pricing === "notSale";
  const input = {
    transfer: notSale ? "notSale" : "sale",
    ...{ carryingAmount: WIDEST, fairValue: WIDEST, price: WIDEST, annualRent: WIDEST },
    ...{ term: "30", discountRate: "99.99" },
  };
  const claims = { pricing, gainShare };
  const result = notSale
    ? { financialLiability: WIDEST, entryTotal: WIDEST, claims }
    : {
        annuityFactor: "99.9999",
        ...Object.fromEntries(saleFigures.map((key) => [key, WIDEST])),
        claims,
      };
  const context = { scope: "saleLeaseback", language, teaching, input, result } as const;
  return demoInterpretAnswer(context as AiInterpretContext).length;
}

describe("demoSaleLeaseback without a sale", () => {
  it("i: word for word as the recompute prints it", () => {
    const zh = answer("zh", fa43Cases.i.input);
    expect(zh).toBe(`${opening.zh}${printedI.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(423);
    const en = answer("en", fa43Cases.i.input);
    expect(en).toBe(`${[opening.en, ...printedI.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(893);
    expect(answer("en", fa43Cases.i.input, false)).toBe([opening.en, ...printedI.en].join(" "));
  });

  it.each(notSales)("%s says notSale's words, no present value or asset figure", (_, input) => {
    const result = saleLeasebackResult(input);
    expect(result.claims).toEqual({ pricing: "notSale", gainShare: "notSale" });
    const { said, unsaid } = claimExpectations(result);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
      expect(text).not.toMatch(/使用权资产 \d|right-of-use asset \d|年金现值系数|Annuity factor/u);
    }
  });

  it("r3s: the rent that breaks rule 3 for a sale is quoted, legal without one", () => {
    expect(answer("zh", fa43Cases.r3s.input)).toContain("每年年末支付租金 750,000.00，");
  });
});

describe("demoSaleLeaseback D990 bounds", () => {
  it("D990 structural bound: all ten claim combinations at the widest fit", () => {
    const fixed = [fa43Sample, ...Object.values(fa43Cases).map(({ input }) => input)];
    for (const input of fixed)
      for (const text of everyAnswer(input))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds: Record<string, number> = {};
    const widest: Record<string, string[]> = {};
    const measured: Record<string, number> = {};
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}`;
        const lengths = combinations.map((combination) =>
          lengthOf(language, teaching, combination),
        );
        bounds[key] = Math.max(...lengths);
        widest[key] = combinations.filter((_, at) => lengths[at] === bounds[key]);
        measured[key] = Math.max(...fixed.map((input) => answer(language, input, teaching).length));
        expect(measured[key]).toBeLessThanOrEqual(bounds[key]);
      }
    console.info("FA-43 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama88.py).
    expect(bounds).toEqual({ "zh+principles": 644, zh: 462, "en+principles": 1150, en: 721 });
    expect(widest).toEqual({
      "zh+principles": ["aboveFair/mostRecognized"],
      zh: ["aboveFair/mostRecognized"],
      "en+principles": ["belowFair/mostDeferred"],
      en: ["belowFair/mostDeferred"],
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(50);
  });

  it("D990: the search's starts cover all ten claim combinations", () => {
    expect(combinations).toHaveLength(10);
    const entry = searchEntries.find(({ scope }) => scope === "saleLeaseback");
    if (!entry?.claim) throw new Error("saleLeaseback is not registered with its claims");
    const seen = startsOf(entry).map(({ inputs }) => {
      const { claims } = saleLeasebackResult(inputs as SaleLeasebackInput);
      return `${claims.pricing}/${claims.gainShare}`;
    });
    expect([...new Set(seen)].sort()).toEqual([...combinations].sort());
  });
});
